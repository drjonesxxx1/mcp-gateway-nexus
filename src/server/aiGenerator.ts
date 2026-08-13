import { MCPServerDefinition, ToolDefinition } from '../types.js';

const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://10.30.20.128:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma4:26b';

async function callLocalModel(prompt: string): Promise<string> {
  const res = await fetch(`${OLLAMA_HOST}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      messages: [{ role: 'user', content: prompt }],
      stream: false,
      format: 'json',
      keep_alive: '30m',
      options: { num_predict: 4096, temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(180000),
  });
  if (!res.ok) {
    throw new Error(`Ollama HTTP ${res.status} (${res.statusText})`);
  }
  const data = await res.json();
  let content = data?.message?.content || '';
  if (!content) content = data?.message?.thinking || '';
  content = content.trim();
  if (!content) throw new Error('Empty response from local model');
  return content;
}

export interface GeneratedMCPResponse {
  serverName: string;
  description: string;
  category: MCPServerDefinition['category'];
  type: 'custom_script' | 'webhook';
  toolName: string;
  toolDescription: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
  customScript?: string;
  webhookConfig?: {
    url: string;
    method: 'GET' | 'POST' | 'PUT';
    headers?: Record<string, string>;
    bodyTemplate?: string;
  };
  sampleArgs: Record<string, any>;
}

export async function generateMCPToolFromPrompt(prompt: string): Promise<GeneratedMCPResponse> {
  try {
    const systemPrompt = `You are an expert Model Context Protocol (MCP) tool builder.
Given the following user request or API prompt, construct a complete MCP Tool configuration in strict JSON.

User Request: "${prompt}"

Respond ONLY with valid JSON (no markdown ticks or commentary) matching this TypeScript schema:
{
  "serverName": "descriptive server name (e.g. Stock Ticker MCP)",
  "description": "clear description of what this server does",
  "category": "web" | "code" | "data" | "media" | "memory" | "network" | "custom" | "dev",
  "type": "custom_script" or "webhook",
  "toolName": "snake_case_tool_name",
  "toolDescription": "detailed description of what the tool accomplishes",
  "inputSchema": {
    "type": "object",
    "properties": {
      "param1": { "type": "string", "description": "param description" }
    },
    "required": ["param1"]
  },
  "customScript": "Async JavaScript function body code using (args, fetch). Return a JSON object. Example: const res = await fetch(\`https://api.example.com/data?q=\${encodeURIComponent(args.query)}\`); return await res.json();",
  "webhookConfig": {
    "url": "https://api.example.com/v1/resource?id={{id}}",
    "method": "GET" or "POST",
    "bodyTemplate": "{\\"query\\": \\"{{query}}\\"}"
  },
  "sampleArgs": { "param1": "sample_value" }
}

Provide executable JavaScript code for customScript or accurate URL template for webhookConfig. Use fetch() if HTTP calls are needed inside customScript.`;

    const rawText = await callLocalModel(systemPrompt);
    const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    return parsed;
  } catch (err) {
    console.warn('Local model generation failed, using heuristic fallback:', err);
    return generateFallbackMCP(prompt);
  }
}

function generateFallbackMCP(prompt: string): GeneratedMCPResponse {
  const cleanPrompt = prompt.trim();
  const lower = cleanPrompt.toLowerCase();

  let toolName = cleanPrompt.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/(^_|_$)/g, '');
  if (!toolName || toolName.length < 3) toolName = 'ai_custom_mcp_tool';

  if (lower.includes('calc') || fontCheck(lower, ['math', 'sum', 'convert', 'tax', 'price'])) {
    return {
      serverName: `${capitalize(cleanPrompt)} MCP Tool`,
      description: `Calculates and evaluates data based on: ${cleanPrompt}`,
      category: 'code',
      type: 'custom_script',
      toolName: `${toolName}_calculator`,
      toolDescription: `Perform evaluation and conversion for ${cleanPrompt}`,
      inputSchema: {
        type: 'object',
        properties: {
          inputVal: { type: 'string', description: 'Input value or mathematical expression' },
          unit: { type: 'string', description: 'Target unit or operation mode' },
        },
        required: ['inputVal'],
      },
      customScript: `
// Custom generated JS evaluator
const val = args.inputVal || '0';
const num = parseFloat(val) || 0;
return {
  originalInput: val,
  numericValue: num,
  doubled: num * 2,
  squared: Math.pow(num, 2),
  timestamp: new Date().toISOString()
};
      `,
      sampleArgs: { inputVal: '42', unit: 'metric' },
    };
  }

  return {
    serverName: `${capitalize(cleanPrompt)} MCP`,
    description: `Auto-generated MCP tool for processing: ${cleanPrompt}`,
    category: 'custom',
    type: 'custom_script',
    toolName: toolName,
    toolDescription: `Processes and transforms data according to request: ${cleanPrompt}`,
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text or data payload to analyze or transform' },
      },
      required: ['text'],
    },
    customScript: `
// Generated JavaScript handler
const input = args.text || '';
return {
  status: 'success',
  processedText: input.toUpperCase(),
  charCount: input.length,
  wordCount: input.trim().split(/\\s+/).filter(Boolean).length,
  processedAt: new Date().toISOString()
};
    `,
    sampleArgs: { text: 'Hello MCP Hub World!' },
  };
}

function fontCheck(str: string, words: string[]) {
  return words.some(w => str.includes(w));
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
