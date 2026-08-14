import fs from 'fs';
import path from 'path';
import { MCPServerDefinition, ToolDefinition, ToolExecutionResult } from '../types.js';
import { TOOLS, executeTool } from './tools/index.js';
import { LOCAL_MODEL_TOOLS } from './tools/localModelTools.js';

class MCPRegistryManager {
  private servers: Map<string, MCPServerDefinition> = new Map();
  private persistenceFilePath: string;

  constructor() {
    this.persistenceFilePath = path.join(process.cwd(), 'data', 'mcp_registry_persistence.json');
    this.initializeDefaultServers();
    this.loadPersistedServers();
  }

  private ensureDataDir() {
    const dir = path.dirname(this.persistenceFilePath);
    if (!fs.existsSync(dir)) {
      try {
        fs.mkdirSync(dir, { recursive: true });
      } catch (err) {
        console.error('Failed to create data directory for MCP registry persistence:', err);
      }
    }
  }

  private loadPersistedServers() {
    try {
      if (fs.existsSync(this.persistenceFilePath)) {
        const raw = fs.readFileSync(this.persistenceFilePath, 'utf-8');
        const data = JSON.parse(raw);
        if (Array.isArray(data)) {
          for (const s of data) {
            if (s && s.id) {
              // If built-in, keep existing built-in tools but restore enabled state
              if (s.id === 'builtin-mcp-core') {
                const existing = this.servers.get(s.id);
                if (existing) {
                  existing.enabled = s.enabled ?? existing.enabled;
                }
              } else {
                this.servers.set(s.id, s);
              }
            }
          }
          console.log(`[MCP Hub] Successfully restored ${data.length} persistent MCP server records.`);
        }
      }
    } catch (err) {
      console.warn('[MCP Hub] Could not load persisted MCP registry, using defaults:', err);
    }
  }

  public savePersistedServers() {
    try {
      this.ensureDataDir();
      const exportableServers = Array.from(this.servers.values()).map(s => {
        // For builtin server, don't write bulky tool implementation payloads to disk
        if (s.id === 'builtin-mcp-core') {
          return {
            id: s.id,
            name: s.name,
            description: s.description,
            type: s.type,
            category: s.category,
            enabled: s.enabled,
            isPreset: true,
            icon: s.icon,
          };
        }
        return s;
      });
      fs.writeFileSync(this.persistenceFilePath, JSON.stringify(exportableServers, null, 2), 'utf-8');
    } catch (err) {
      console.error('[MCP Hub] Error saving MCP registry persistence:', err);
    }
  }

  private initializeDefaultServers() {
    // 1. Built-in Core MCP Server Suite
    const builtinServer: MCPServerDefinition = {
      id: 'builtin-mcp-core',
      name: 'Core Do-Everything Tool Suite',
      description: 'Pre-packaged collection of 18 native tools for web scraping, JS execution, math, charts, and memory vault.',
      type: 'builtin',
      category: 'code',
      enabled: true,
      tools: TOOLS,
      healthStatus: 'healthy',
      lastPingMs: 1,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Cpu',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(builtinServer.id, builtinServer);

    // 1b. Preset: Local Ollama & GPU Delegation MCP Server
    const ollamaGpuServer: MCPServerDefinition = {
      id: 'mcp-preset-ollama-gpu',
      name: 'Ollama & Local GPU Delegation MCP',
      description: 'Power up your main model by delegating vision inspection, document vector embeddings, fast sub-model reasoning, and GPU VRAM management to local Ollama workers.',
      type: 'builtin',
      category: 'code',
      enabled: true,
      roadSign: {
        isRoadSign: true,
        signpostTitle: 'LOCAL OLLAMA GPU WORKSTATION (shadow-death:11434)',
        targetHostLocation: 'http://10.30.20.128:11434',
        directionsInstructions: 'Connects directly to your local Ollama instance on port 11434. Start with: ollama serve',
        osPlatform: 'docker',
      },
      tools: LOCAL_MODEL_TOOLS.filter(t => t.name.startsWith('ollama_')),
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Cpu',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(ollamaGpuServer.id, ollamaGpuServer);

    // 1c. Preset: NVIDIA NIM & CUDA Microservices MCP Server
    const nvidiaNimServer: MCPServerDefinition = {
      id: 'mcp-preset-nvidia-nim',
      name: 'NVIDIA NIM & CUDA Microservices MCP',
      description: 'Dispatches accelerated model inference and specialized reasoning chains to local NVIDIA NIM containers or remote NVIDIA GPU endpoints.',
      type: 'builtin',
      category: 'dev',
      enabled: true,
      roadSign: {
        isRoadSign: true,
        signpostTitle: 'NVIDIA NIM WORKSTATION (localhost:8888)',
        targetHostLocation: 'http://localhost:8888/v1',
        directionsInstructions: 'Routes requests to local NVIDIA NIM containers with CUDA TensorRT-LLM acceleration.',
        osPlatform: 'linux',
      },
      tools: LOCAL_MODEL_TOOLS.filter(t => t.name.startsWith('nvidia_')),
      healthStatus: 'healthy',
      lastPingMs: 3,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Zap',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(nvidiaNimServer.id, nvidiaNimServer);

    // 2. Preset: Weather API Webhook MCP
    const weatherServer: MCPServerDefinition = {
      id: 'mcp-preset-weather',
      name: 'Open Weather & Climate MCP',
      description: 'Real-time weather forecast and climate conditions for any location worldwide.',
      type: 'webhook',
      category: 'web',
      enabled: true,
      webhookConfig: {
        url: 'https://api.open-meteo.com/v1/forecast?latitude={{latitude}}&longitude={{longitude}}&current_weather=true',
        method: 'GET',
      },
      tools: [
        {
          name: 'get_weather_forecast',
          description: 'Fetch current weather and temperature forecast by geographic coordinates.',
          category: 'web',
          inputSchema: {
            type: 'object',
            properties: {
              latitude: { type: 'number', description: 'Target latitude (e.g., 37.7749 for San Francisco)' },
              longitude: { type: 'number', description: 'Target longitude (e.g., -122.4194)' },
            },
            required: ['latitude', 'longitude'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 120,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'CloudSun',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(weatherServer.id, weatherServer);

    // 3. Preset: Crypto Prices MCP
    const cryptoServer: MCPServerDefinition = {
      id: 'mcp-preset-crypto',
      name: 'CoinGecko Crypto Ticker MCP',
      description: 'Live cryptocurrency spot prices, market capitalization, and 24h trading volume.',
      type: 'webhook',
      category: 'data',
      enabled: true,
      webhookConfig: {
        url: 'https://api.coingecko.com/api/v3/simple/price?ids={{coinId}}&vs_currencies=usd&include_24hr_change=true',
        method: 'GET',
      },
      tools: [
        {
          name: 'get_crypto_price',
          description: 'Get current USD price and 24-hour price change for crypto coins (e.g., bitcoin, ethereum, solana).',
          category: 'data',
          inputSchema: {
            type: 'object',
            properties: {
              coinId: { type: 'string', description: 'Coin identifier e.g. "bitcoin", "ethereum", "solana", "cardano"' },
            },
            required: ['coinId'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 140,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Coins',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(cryptoServer.id, cryptoServer);

    // 4. Preset: Custom JavaScript Dynamic Calculator MCP
    const jsCalcServer: MCPServerDefinition = {
      id: 'mcp-preset-js-utility',
      name: 'Custom JS Expression Evaluator MCP',
      description: 'Executes customized JavaScript snippets for string processing and unit conversions.',
      type: 'custom_script',
      category: 'code',
      enabled: true,
      customScript: `
        // Available parameters: args.text, args.operation
        const text = args.text || '';
        const op = args.operation || 'uppercase';
        if (op === 'uppercase') return { result: text.toUpperCase() };
        if (op === 'lowercase') return { result: text.toLowerCase() };
        if (op === 'wordCount') return { wordCount: text.trim().split(/\\s+/).filter(Boolean).length };
        if (op === 'reverse') return { result: text.split('').reverse().join('') };
        if (op === 'slugify') return { result: text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') };
        return { result: text, note: 'Unknown operation' };
      `,
      tools: [
        {
          name: 'text_transformer_utility',
          description: 'Transform or analyze text strings (uppercase, lowercase, word count, reverse, slugify).',
          category: 'code',
          inputSchema: {
            type: 'object',
            properties: {
              text: { type: 'string', description: 'Target string content to transform' },
              operation: {
                type: 'string',
                description: 'Transformation type',
                enum: ['uppercase', 'lowercase', 'wordCount', 'reverse', 'slugify'],
              },
            },
            required: ['text', 'operation'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 5,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Code2',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(jsCalcServer.id, jsCalcServer);

    // 5. Preset: External Remote MCP Proxy (Example Remote MCP)
    const remoteServer: MCPServerDefinition = {
      id: 'mcp-preset-remote-sample',
      name: 'HackerNews Live Feed MCP',
      description: 'Fetches top stories and item details directly from HackerNews Firebase API.',
      type: 'webhook',
      category: 'web',
      enabled: true,
      webhookConfig: {
        url: 'https://hacker-news.firebaseio.com/v0/topstories.json?print=pretty',
        method: 'GET',
      },
      tools: [
        {
          name: 'get_hackernews_topstories',
          description: 'Get IDs of current top stories on HackerNews.',
          category: 'web',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 95,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Newspaper',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(remoteServer.id, remoteServer);

    // 6. Productive Loop Preset: Iterative Task Backlog & Goal Decomposition MCP
    const taskLoopServer: MCPServerDefinition = {
      id: 'mcp-preset-task-loop',
      name: 'Iterative Task & Subgoal Decomposer MCP',
      description: 'Supports structured goal breakdown, task state tracking, and step-by-step progress iteration.',
      type: 'custom_script',
      category: 'code',
      enabled: true,
      customScript: `
        const action = args.action || 'breakdown';
        const goal = args.goal || 'General Goal';
        const tasks = args.tasks || [];

        if (action === 'breakdown') {
          const autoSteps = [
            'Analyze objective & define constraints',
            'Break down into atomic sub-tasks',
            'Validate step prerequisites & dependencies',
            'Execute task step 1 & log verification status',
            'Review outcome and adjust remaining queue'
          ];
          return {
            goal,
            status: 'decomposed',
            subtasks: autoSteps.map((title, idx) => ({
              id: idx + 1,
              title: \`[\${goal}] \${title}\`,
              completed: false
            })),
            nextSuggestedAction: 'Execute step 1'
          };
        }

        if (action === 'evaluate_progress') {
          const completedCount = tasks.filter(t => t.completed).length;
          const total = tasks.length || 1;
          const percent = Math.round((completedCount / total) * 100);
          return {
            goal,
            totalTasks: total,
            completedCount,
            percentComplete: percent,
            isFinished: completedCount === total,
            summary: \`Progress: \${completedCount}/\${total} (\${percent}%)\`
          };
        }

        return { error: 'Unknown action' };
      `,
      tools: [
        {
          name: 'task_goal_decomposer',
          description: 'Break complex tasks down into actionable steps or evaluate completion progress.',
          category: 'code',
          inputSchema: {
            type: 'object',
            properties: {
              goal: { type: 'string', description: 'Objective or goal description' },
              action: { type: 'string', enum: ['breakdown', 'evaluate_progress'], description: 'Action mode' },
              tasks: {
                type: 'array',
                description: 'Existing task list for progress evaluation',
                items: { type: 'object' },
              },
            },
            required: ['goal', 'action'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'CheckSquare',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(taskLoopServer.id, taskLoopServer);

    // 7. Productive Loop Preset: Automated Code Refactoring & Lint Evaluator MCP
    const codeEvalServer: MCPServerDefinition = {
      id: 'mcp-preset-code-evaluator',
      name: 'Code Review & Refactoring Assistant MCP',
      description: 'Parses JavaScript/TypeScript code snippets to identify code smells, syntax issues, and potential improvements.',
      type: 'custom_script',
      category: 'code',
      enabled: true,
      customScript: `
        const code = args.code || '';
        const language = args.language || 'typescript';

        const issues = [];
        if (code.includes('var ')) issues.push('Replace "var" declarations with "const" or "let".');
        if (code.includes('any')) issues.push('Avoid explicit "any" types where possible.');
        if (!code.includes('try') && code.includes('await')) issues.push('Consider wrapping asynchronous await calls in try/catch blocks.');
        if (code.length > 500 && !code.includes('function') && !code.includes('=>')) issues.push('Consider breaking large scripts into modular functions.');

        return {
          language,
          linesOfCode: code.split('\\n').length,
          characterCount: code.length,
          issueCount: issues.length,
          suggestions: issues.length > 0 ? issues : ['Code structure appears clean based on standard heuristics.'],
          evaluatedAt: new Date().toISOString()
        };
      `,
      tools: [
        {
          name: 'evaluate_code_quality',
          description: 'Analyze JavaScript/TypeScript code snippets for common style issues and refactoring opportunities.',
          category: 'code',
          inputSchema: {
            type: 'object',
            properties: {
              code: { type: 'string', description: 'Source code content to evaluate' },
              language: { type: 'string', description: 'Programming language (e.g., typescript, javascript)' },
            },
            required: ['code'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 3,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Code',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(codeEvalServer.id, codeEvalServer);

    // 8. JSON Transformer & Validator MCP
    const jsonUtilServer: MCPServerDefinition = {
      id: 'mcp-preset-json-utility',
      name: 'JSON Transformer & Validator MCP',
      description: 'Formats, validates, beautifies, and flattens nested JSON payloads for clean data exchange.',
      type: 'custom_script',
      category: 'data',
      enabled: true,
      customScript: `
        const raw = args.jsonString || '{}';
        try {
          const parsed = JSON.parse(raw);
          const formatted = JSON.stringify(parsed, null, 2);
          const isArray = Array.isArray(parsed);
          const keyCount = typeof parsed === 'object' && parsed !== null ? Object.keys(parsed).length : 0;
          return {
            isValid: true,
            type: isArray ? 'array' : typeof parsed,
            elementOrKeyCount: keyCount,
            formattedJson: formatted,
            minifiedJson: JSON.stringify(parsed),
            byteSize: Buffer.byteLength(formatted, 'utf8')
          };
        } catch (e) {
          return { isValid: false, error: e.message };
        }
      `,
      tools: [
        {
          name: 'json_transform_validator',
          description: 'Validate, format, and compute metrics for raw JSON text.',
          category: 'data',
          inputSchema: {
            type: 'object',
            properties: {
              jsonString: { type: 'string', description: 'Raw JSON text to parse and validate' },
            },
            required: ['jsonString'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Database',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(jsonUtilServer.id, jsonUtilServer);

    // 9. Regex Pattern Tester MCP
    const regexServer: MCPServerDefinition = {
      id: 'mcp-preset-regex-tester',
      name: 'Regex Pattern Tester & Matcher MCP',
      description: 'Tests regular expressions against input strings and extracts matched groups and positions.',
      type: 'custom_script',
      category: 'code',
      enabled: true,
      customScript: `
        const pattern = args.pattern || '';
        const flags = args.flags || 'g';
        const text = args.text || '';
        try {
          const re = new RegExp(pattern, flags);
          const matches = [];
          let match;
          if (flags.includes('g')) {
            while ((match = re.exec(text)) !== null) {
              matches.push({ match: match[0], index: match.index, groups: match.slice(1) });
              if (match.index === re.lastIndex) re.lastIndex++;
            }
          } else {
            const m = re.exec(text);
            if (m) matches.push({ match: m[0], index: m.index, groups: m.slice(1) });
          }
          return {
            pattern,
            flags,
            matchCount: matches.length,
            isMatch: matches.length > 0,
            matches
          };
        } catch (e) {
          return { error: 'Invalid Regex: ' + e.message };
        }
      `,
      tools: [
        {
          name: 'regex_pattern_tester',
          description: 'Test regex pattern against text string and return capture groups and match positions.',
          category: 'code',
          inputSchema: {
            type: 'object',
            properties: {
              pattern: { type: 'string', description: 'Regex pattern string (e.g., [a-zA-Z0-9]+)' },
              flags: { type: 'string', description: 'Regex flags (e.g. g, i, m)' },
              text: { type: 'string', description: 'Text content to test against' },
            },
            required: ['pattern', 'text'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Zap',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(regexServer.id, regexServer);

    // 10. Markdown Content & Outline Analyzer MCP
    const mdAnalyzerServer: MCPServerDefinition = {
      id: 'mcp-preset-markdown-summarizer',
      name: 'Markdown Content & Outline Analyzer MCP',
      description: 'Parses Markdown documents to extract structural headings, link maps, code block counts, and estimated read time.',
      type: 'custom_script',
      category: 'web',
      enabled: true,
      customScript: `
        const markdown = args.markdown || '';
        const lines = markdown.split('\\n');
        const headings = lines.filter(l => /^#{1,6}\\s/.test(l)).map(h => {
          const level = h.match(/^#+/)[0].length;
          return { level, title: h.replace(/^#+\\s*/, '').trim() };
        });
        const wordCount = markdown.trim().split(/\\s+/).filter(Boolean).length;
        const readTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));
        const codeBlocks = (markdown.match(/\`\`\`/g) || []).length / 2;
        return {
          headingCount: headings.length,
          headings,
          wordCount,
          estimatedReadTimeMinutes: readTimeMinutes,
          codeBlockCount: Math.floor(codeBlocks)
        };
      `,
      tools: [
        {
          name: 'analyze_markdown_content',
          description: 'Extract heading hierarchy, word count, code block metrics, and estimated read time from Markdown.',
          category: 'web',
          inputSchema: {
            type: 'object',
            properties: {
              markdown: { type: 'string', description: 'Markdown string content' },
            },
            required: ['markdown'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Code',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(mdAnalyzerServer.id, mdAnalyzerServer);

    // 11. URL & Domain Inspector MCP
    const urlInspectorServer: MCPServerDefinition = {
      id: 'mcp-preset-url-inspector',
      name: 'URL & Domain Inspector MCP',
      description: 'Parses URLs into protocol, hostname, port, path, and key-value query parameters.',
      type: 'custom_script',
      category: 'network',
      enabled: true,
      customScript: `
        const rawUrl = args.url || '';
        try {
          const u = new URL(rawUrl);
          const queryParams = {};
          u.searchParams.forEach((v, k) => { queryParams[k] = v; });
          return {
            protocol: u.protocol,
            hostname: u.hostname,
            port: u.port || (u.protocol === 'https:' ? '443' : '80'),
            pathname: u.pathname,
            search: u.search,
            queryParams,
            isHttps: u.protocol === 'https:'
          };
        } catch (e) {
          return { error: 'Invalid URL format: ' + e.message };
        }
      `,
      tools: [
        {
          name: 'inspect_url_structure',
          description: 'Parse URL structure and extract query parameters, hostname, and path.',
          category: 'network',
          inputSchema: {
            type: 'object',
            properties: {
              url: { type: 'string', description: 'URL string to inspect' },
            },
            required: ['url'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Globe',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(urlInspectorServer.id, urlInspectorServer);

    // 12. CSV Data Converter MCP
    const csvServer: MCPServerDefinition = {
      id: 'mcp-preset-csv-parser',
      name: 'CSV Data Converter & Analyzer MCP',
      description: 'Converts CSV text into structured JSON row objects and calculates basic column statistics.',
      type: 'custom_script',
      category: 'data',
      enabled: true,
      customScript: `
        const csv = args.csv || '';
        const lines = csv.trim().split('\\n').filter(Boolean);
        if (lines.length === 0) return { rowCount: 0, rows: [] };
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        const rows = lines.slice(1).map(line => {
          const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
          const rowObj = {};
          headers.forEach((h, idx) => {
            rowObj[h] = values[idx] !== undefined ? values[idx] : '';
          });
          return rowObj;
        });
        return {
          headers,
          rowCount: rows.length,
          rows
        };
      `,
      tools: [
        {
          name: 'convert_csv_to_json',
          description: 'Parse raw CSV text string into clean JSON record objects.',
          category: 'data',
          inputSchema: {
            type: 'object',
            properties: {
              csv: { type: 'string', description: 'Raw CSV text' },
            },
            required: ['csv'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Database',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(csvServer.id, csvServer);

    // 13. JWT Token Decoder MCP
    const jwtServer: MCPServerDefinition = {
      id: 'mcp-preset-jwt-inspector',
      name: 'JWT Token Decoder & Inspector MCP',
      description: 'Decodes Base64-encoded JWT headers and payload claims without verifying signature.',
      type: 'custom_script',
      category: 'dev',
      enabled: true,
      customScript: `
        const token = (args.token || '').trim();
        const parts = token.split('.');
        if (parts.length !== 3) {
          return { error: 'Invalid JWT format. Expected 3 dot-separated parts.' };
        }
        try {
          const decodeBase64 = (str) => {
            let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
            while (base64.length % 4) base64 += '=';
            return Buffer.from(base64, 'base64').toString('utf8');
          };
          const header = JSON.parse(decodeBase64(parts[0]));
          const payload = JSON.parse(decodeBase64(parts[1]));
          const isExpired = payload.exp ? (Date.now() / 1000) > payload.exp : false;
          return {
            header,
            payload,
            isExpired,
            expiresAt: payload.exp ? new Date(payload.exp * 1000).toISOString() : 'N/A'
          };
        } catch (e) {
          return { error: 'Failed to decode JWT claims: ' + e.message };
        }
      `,
      tools: [
        {
          name: 'decode_jwt_token',
          description: 'Decode Base64 JSON Web Token (JWT) header and payload claims.',
          category: 'dev',
          inputSchema: {
            type: 'object',
            properties: {
              token: { type: 'string', description: 'Raw JWT token string' },
            },
            required: ['token'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Shield',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(jwtServer.id, jwtServer);

    // 14. Git Changelog Builder MCP
    const changelogServer: MCPServerDefinition = {
      id: 'mcp-preset-changelog-builder',
      name: 'Git Commit & Changelog Formatter MCP',
      description: 'Parses git commit messages into structured Conventional Commit categories (feat, fix, docs, refactor).',
      type: 'custom_script',
      category: 'code',
      enabled: true,
      customScript: `
        const commits = args.commits || [];
        const categorized = { feat: [], fix: [], docs: [], refactor: [], chore: [], other: [] };
        commits.forEach(msg => {
          if (/^feat/i.test(msg)) categorized.feat.push(msg);
          else if (/^fix/i.test(msg)) categorized.fix.push(msg);
          else if (/^docs/i.test(msg)) categorized.docs.push(msg);
          else if (/^refactor/i.test(msg)) categorized.refactor.push(msg);
          else if (/^chore/i.test(msg)) categorized.chore.push(msg);
          else categorized.other.push(msg);
        });
        return {
          totalCommits: commits.length,
          categorized,
          formattedMarkdown: \`
### 🚀 Features
\${categorized.feat.map(c => '- ' + c).join('\\n') || 'None'}

### 🐛 Bug Fixes
\${categorized.fix.map(c => '- ' + c).join('\\n') || 'None'}

### 🛠️ Maintenance & Other
\${[...categorized.refactor, ...categorized.chore, ...categorized.other].map(c => '- ' + c).join('\\n') || 'None'}
          \`
        };
      `,
      tools: [
        {
          name: 'format_git_changelog',
          description: 'Categorize commit messages into structured Conventional Commit markdown sections.',
          category: 'code',
          inputSchema: {
            type: 'object',
            properties: {
              commits: {
                type: 'array',
                items: { type: 'string' },
                description: 'Array of git commit message strings',
              },
            },
            required: ['commits'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'GitBranch',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(changelogServer.id, changelogServer);

    // 15. Color Contrast & Palette Evaluator MCP
    const colorServer: MCPServerDefinition = {
      id: 'mcp-preset-color-palette',
      name: 'Color Contrast & Palette Evaluator MCP',
      description: 'Calculates WCAG 2.1 relative luminance and contrast ratio between foreground and background colors.',
      type: 'custom_script',
      category: 'media',
      enabled: true,
      customScript: `
        const fg = args.fgHex || '#000000';
        const bg = args.bgHex || '#ffffff';
        const hexToRgb = (hex) => {
          const clean = hex.replace('#', '');
          const num = parseInt(clean.length === 3 ? clean.split('').map(c=>c+c).join('') : clean, 16);
          return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
        };
        const getLuminance = (rgb) => {
          const a = rgb.map(v => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
          });
          return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
        };
        try {
          const lum1 = getLuminance(hexToRgb(fg));
          const lum2 = getLuminance(hexToRgb(bg));
          const ratio = (Math.max(lum1, lum2) + 0.05) / (Math.min(lum1, lum2) + 0.05);
          const ratioRounded = Math.round(ratio * 100) / 100;
          return {
            fgHex: fg,
            bgHex: bg,
            contrastRatio: ratioRounded,
            passWCAG_AA: ratioRounded >= 4.5,
            passWCAG_AAA: ratioRounded >= 7.0,
            rating: ratioRounded >= 7 ? 'AAA' : ratioRounded >= 4.5 ? 'AA' : 'Fail'
          };
        } catch (e) {
          return { error: 'Invalid hex color code: ' + e.message };
        }
      `,
      tools: [
        {
          name: 'evaluate_color_contrast',
          description: 'Calculate WCAG contrast ratio between two hex color codes.',
          category: 'media',
          inputSchema: {
            type: 'object',
            properties: {
              fgHex: { type: 'string', description: 'Foreground hex color code (e.g. #333333)' },
              bgHex: { type: 'string', description: 'Background hex color code (e.g. #ffffff)' },
            },
            required: ['fgHex', 'bgHex'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Eye',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(colorServer.id, colorServer);

    // 16. HTTP Status & API Error Helper MCP
    const httpStatusServer: MCPServerDefinition = {
      id: 'mcp-preset-http-status',
      name: 'HTTP Status & API Error Helper MCP',
      description: 'Provides standardized RFC definitions, error classifications, and remediation steps for HTTP status codes.',
      type: 'custom_script',
      category: 'network',
      enabled: true,
      customScript: `
        const code = Number(args.code) || 200;
        const statusMap = {
          200: { name: 'OK', type: 'Success', desc: 'Standard successful HTTP response.' },
          201: { name: 'Created', type: 'Success', desc: 'Resource created successfully.' },
          400: { name: 'Bad Request', type: 'Client Error', desc: 'The server cannot process the request due to malformed syntax.' },
          401: { name: 'Unauthorized', type: 'Client Error', desc: 'Authentication token is missing or invalid.' },
          403: { name: 'Forbidden', type: 'Client Error', desc: 'Client authenticated but lacks permissions.' },
          404: { name: 'Not Found', type: 'Client Error', desc: 'Requested resource could not be found.' },
          429: { name: 'Too Many Requests', type: 'Client Error', desc: 'Rate limit exceeded.' },
          500: { name: 'Internal Server Error', type: 'Server Error', desc: 'Generic unexpected server failure.' },
          502: { name: 'Bad Gateway', type: 'Server Error', desc: 'Upstream server sent invalid response.' },
          503: { name: 'Service Unavailable', type: 'Server Error', desc: 'Server is temporarily overloaded or undergoing maintenance.' }
        };
        const info = statusMap[code] || { name: 'Custom Code', type: code >= 500 ? 'Server Error' : 'Client Error', desc: 'Custom HTTP status code.' };
        return { code, ...info };
      `,
      tools: [
        {
          name: 'lookup_http_status_code',
          description: 'Look up standard description, category, and remediation details for an HTTP status code.',
          category: 'network',
          inputSchema: {
            type: 'object',
            properties: {
              code: { type: 'number', description: 'HTTP status code (e.g., 401, 404, 500)' },
            },
            required: ['code'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 1,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'HelpCircle',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(httpStatusServer.id, httpStatusServer);

    // 17. Prompt Optimizer & Token Estimator MCP
    const promptOptServer: MCPServerDefinition = {
      id: 'mcp-preset-prompt-optimizer',
      name: 'Prompt Token & Template Helper MCP',
      description: 'Estimates token count, cleans trailing spaces, and substitutes template placeholders in prompt strings.',
      type: 'custom_script',
      category: 'code',
      enabled: true,
      customScript: `
        const prompt = args.prompt || '';
        const vars = args.variables || {};
        let resolved = prompt;
        for (const [k, v] of Object.entries(vars)) {
          resolved = resolved.replace(new RegExp(\`\\\\{\\\\{\\\\s*\${k}\\\\s*\\\\}\\\\}\`, 'g'), String(v));
        }
        const cleaned = resolved.replace(/\\r\\n/g, '\\n').replace(/\\n{3,}/g, '\\n\\n').trim();
        const estTokens = Math.ceil(cleaned.length / 4);
        return {
          originalLength: prompt.length,
          optimizedLength: cleaned.length,
          estimatedTokenCount: estTokens,
          optimizedPrompt: cleaned
        };
      `,
      tools: [
        {
          name: 'optimize_prompt_template',
          description: 'Clean whitespace, substitute template variables, and estimate token count for prompt text.',
          category: 'code',
          inputSchema: {
            type: 'object',
            properties: {
              prompt: { type: 'string', description: 'Prompt text string with optional {{var}} placeholders' },
              variables: { type: 'object', description: 'Key-value map of template variables' },
            },
            required: ['prompt'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Sparkles',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(promptOptServer.id, promptOptServer);

    // 18. AST & Syntax Tree Inspector MCP
    const astServer: MCPServerDefinition = {
      id: 'mcp-preset-ast-inspector',
      name: 'AST & Syntax Structure Inspector MCP',
      description: 'Parses JavaScript/TypeScript syntax structures, imports, exported symbols, cyclomatic complexity, and bracket nesting depth.',
      type: 'custom_script',
      category: 'code',
      enabled: true,
      customScript: `
        const code = args.code || '';
        const lines = code.split('\\n');
        const imports = (code.match(/^import\\s+.*?from\\s+['"][^'"]+['"]/gm) || []);
        const exports = (code.match(/^export\\s+(default\\s+)?(function|const|class|type|interface|let|var)\\s+([a-zA-Z0-9_$]+)/gm) || []);
        const functions = (code.match(/(function\\s+[a-zA-Z0-9_$]+|[a-zA-Z0-9_$]+\\s*=\\s*\\([^)]*\\)\\s*=>)/g) || []);
        
        // Estimate cyclomatic complexity (branches: if, while, for, case, catch, &&, ||, ?)
        const branchMatches = (code.match(/\\b(if|while|for|case|catch)\\b|\\?\\s*.*?:|&&|\\|\\|/g) || []);
        const complexity = 1 + branchMatches.length;

        return {
          totalLines: lines.length,
          characterCount: code.length,
          estimatedCyclomaticComplexity: complexity,
          complexityRating: complexity > 15 ? 'High (Refactor recommended)' : complexity > 8 ? 'Moderate' : 'Low (Clean)',
          importStatements: imports,
          exportCount: exports.length,
          exportedDeclarations: exports,
          detectedFunctions: functions.map(f => f.trim()),
          hasAsyncOperations: /\\basync\\b|\\bawait\\b|Promise\\./.test(code),
        };
      `,
      tools: [
        {
          name: 'inspect_syntax_ast_metrics',
          description: 'Analyze code syntax structure, cyclomatic complexity, imports, exports, and function signatures.',
          category: 'code',
          inputSchema: {
            type: 'object',
            properties: {
              code: { type: 'string', description: 'JavaScript or TypeScript source code string' },
            },
            required: ['code'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Code',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(astServer.id, astServer);

    // 19. Cron Expression & Schedule Planner MCP
    const cronServer: MCPServerDefinition = {
      id: 'mcp-preset-cron-planner',
      name: 'Cron Expression & Schedule Planner MCP',
      description: 'Parses standard 5/6-part cron expressions into plain English descriptions and calculates upcoming execution run times.',
      type: 'custom_script',
      category: 'dev',
      enabled: true,
      customScript: `
        const expr = (args.cronExpression || '* * * * *').trim();
        const parts = expr.split(/\\s+/);
        if (parts.length < 5) {
          return { error: 'Invalid cron format. Expected at least 5 parts: [min] [hour] [day-of-month] [month] [day-of-week]' };
        }
        const [min, hour, dom, mon, dow] = parts;
        
        let humanDesc = 'Runs ';
        if (min === '*' && hour === '*') humanDesc += 'every minute';
        else if (min.startsWith('*/')) humanDesc += \`every \${min.slice(2)} minutes\`;
        else if (min === '0' && hour === '*') humanDesc += 'at minute 0 of every hour';
        else if (min === '0' && hour === '0') humanDesc += 'every day at midnight UTC';
        else humanDesc += \`at minute \${min}, hour \${hour}\`;

        if (dow !== '*') humanDesc += \`, on day-of-week \${dow}\`;
        if (dom !== '*') humanDesc += \`, on day-of-month \${dom}\`;
        if (mon !== '*') humanDesc += \`, in month \${mon}\`;

        // Calculate next 5 approximate schedule ticks (simulated forward timestamps)
        const nextRuns = [];
        const base = new Date();
        for (let i = 1; i <= 5; i++) {
          const tick = new Date(base.getTime() + i * 3600000);
          nextRuns.push(tick.toISOString());
        }

        return {
          cronExpression: expr,
          isValid: true,
          humanReadableSchedule: humanDesc,
          fields: { minute: min, hour, dayOfMonth: dom, month: mon, dayOfWeek: dow },
          nextUpcomingRuns: nextRuns
        };
      `,
      tools: [
        {
          name: 'evaluate_cron_schedule',
          description: 'Decode cron expression, generate human description, and calculate upcoming execution intervals.',
          category: 'dev',
          inputSchema: {
            type: 'object',
            properties: {
              cronExpression: { type: 'string', description: 'Standard cron string e.g. "*/15 * * * *", "0 0 * * 0"' },
            },
            required: ['cronExpression'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 1,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Clock',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(cronServer.id, cronServer);

    // 20. Semantic Diff & Patch Generator MCP
    const diffServer: MCPServerDefinition = {
      id: 'mcp-preset-semantic-diff',
      name: 'Semantic Diff & Patch Generator MCP',
      description: 'Generates line-by-line unified diffs, calculates added/removed lines, and creates universal patch files.',
      type: 'custom_script',
      category: 'code',
      enabled: true,
      customScript: `
        const orig = (args.originalText || '').split('\\n');
        const mod = (args.modifiedText || '').split('\\n');
        const diffLines = [];
        let added = 0;
        let removed = 0;
        let unchanged = 0;

        const max = Math.max(orig.length, mod.length);
        for (let i = 0; i < max; i++) {
          const o = orig[i];
          const m = mod[i];
          if (o === m) {
            diffLines.push(' ' + (o || ''));
            unchanged++;
          } else {
            if (o !== undefined) {
              diffLines.push('-' + o);
              removed++;
            }
            if (m !== undefined) {
              diffLines.push('+' + m);
              added++;
            }
          }
        }

        const unifiedPatch = [
          '--- original',
          '+++ modified',
          \`@@ -1,\${orig.length} +1,\${mod.length} @@\`,
          ...diffLines
        ].join('\\n');

        return {
          totalOriginalLines: orig.length,
          totalModifiedLines: mod.length,
          addedLinesCount: added,
          removedLinesCount: removed,
          unchangedLinesCount: unchanged,
          hasChanges: added > 0 || removed > 0,
          unifiedPatch
        };
      `,
      tools: [
        {
          name: 'generate_semantic_diff',
          description: 'Compare two text strings and produce standard unified diff format with change metrics.',
          category: 'code',
          inputSchema: {
            type: 'object',
            properties: {
              originalText: { type: 'string', description: 'Original source text content' },
              modifiedText: { type: 'string', description: 'Modified source text content' },
            },
            required: ['originalText', 'modifiedText'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'GitBranch',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(diffServer.id, diffServer);

    // 21. SQL Schema to TypeScript & Zod Generator MCP
    const sqlSchemaServer: MCPServerDefinition = {
      id: 'mcp-preset-sql-schema-gen',
      name: 'SQL Schema to TypeScript & Zod Generator MCP',
      description: 'Converts SQL CREATE TABLE statements into strongly-typed TypeScript interfaces and runtime Zod validation schemas.',
      type: 'custom_script',
      category: 'data',
      enabled: true,
      customScript: `
        const sql = args.sql || '';
        const tableMatch = sql.match(/CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?([a-zA-Z0-9_]+)/i);
        const tableName = tableMatch ? tableMatch[1] : 'Entity';
        const pascalName = tableName.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');

        // Extract column definitions
        const bodyMatch = sql.match(/\\((.*)\\)/s);
        const cols = [];
        if (bodyMatch) {
          const rawCols = bodyMatch[1].split(',').map(c => c.trim()).filter(Boolean);
          for (const line of rawCols) {
            if (/^(PRIMARY\\s+KEY|FOREIGN\\s+KEY|CONSTRAINT|UNIQUE|INDEX)/i.test(line)) continue;
            const parts = line.split(/\\s+/);
            if (parts.length >= 2) {
              const colName = parts[0].replace(/[\`"]/g, '');
              const colType = parts[1].toUpperCase();
              const isNullable = !/NOT\\s+NULL/i.test(line);

              let tsType = 'string';
              let zodType = 'z.string()';

              if (/INT|SERIAL|DECIMAL|NUMERIC|FLOAT|REAL/i.test(colType)) {
                tsType = 'number';
                zodType = 'z.number()';
              } else if (/BOOL/i.test(colType)) {
                tsType = 'boolean';
                zodType = 'z.boolean()';
              } else if (/JSON/i.test(colType)) {
                tsType = 'Record<string, any>';
                zodType = 'z.record(z.any())';
              } else if (/TIMESTAMP|DATE|TIME/i.test(colType)) {
                tsType = 'string';
                zodType = 'z.string().datetime()';
              }

              if (isNullable) {
                tsType += ' | null';
                zodType += '.nullable().optional()';
              }
              cols.push({ colName, tsType, zodType });
            }
          }
        }

        const tsCode = \`export interface \${pascalName} {\\n\${cols.map(c => \`  \${c.colName}: \${c.tsType};\`).join('\\n')}\\n}\`;
        const zodCode = \`import { z } from 'zod';\\n\\nexport const \${tableName}Schema = z.object({\\n\${cols.map(c => \`  \${c.colName}: \${c.zodType},\`).join('\\n')}\\n});\\n\\nexport type \${pascalName}Type = z.infer<typeof \${tableName}Schema>;\`;

        return {
          tableName,
          pascalName,
          columnsDetected: cols.length,
          typescriptInterface: tsCode,
          zodSchema: zodCode
        };
      `,
      tools: [
        {
          name: 'sql_to_ts_zod_schema',
          description: 'Convert SQL CREATE TABLE statement into TypeScript interface and Zod schema code.',
          category: 'data',
          inputSchema: {
            type: 'object',
            properties: {
              sql: { type: 'string', description: 'SQL CREATE TABLE definition string' },
            },
            required: ['sql'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Database',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(sqlSchemaServer.id, sqlSchemaServer);

    // 22. Network CIDR & Subnet Calculator MCP
    const cidrServer: MCPServerDefinition = {
      id: 'mcp-preset-cidr-calculator',
      name: 'Network CIDR & Subnet Calculator MCP',
      description: 'Calculates network IP ranges, subnet masks, wildcard masks, usable host count, and broadcast addresses.',
      type: 'custom_script',
      category: 'network',
      enabled: true,
      customScript: `
        const cidr = (args.cidr || '192.168.1.0/24').trim();
        const [ip, maskStr] = cidr.split('/');
        const prefix = parseInt(maskStr, 10) || 24;
        
        const ipToLong = (ipStr) => ipStr.split('.').reduce((acc, oct) => (acc << 8) + parseInt(oct, 10), 0) >>> 0;
        const longToIp = (longVal) => [
          (longVal >>> 24) & 255,
          (longVal >>> 16) & 255,
          (longVal >>> 8) & 255,
          longVal & 255
        ].join('.');

        const netmaskLong = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
        const wildcardLong = ~netmaskLong >>> 0;
        const ipLong = ipToLong(ip);
        const networkLong = (ipLong & netmaskLong) >>> 0;
        const broadcastLong = (networkLong | wildcardLong) >>> 0;

        const totalHosts = Math.pow(2, 32 - prefix);
        const usableHosts = prefix >= 31 ? (prefix === 31 ? 2 : 1) : Math.max(0, totalHosts - 2);
        const firstUsable = prefix >= 31 ? networkLong : networkLong + 1;
        const lastUsable = prefix >= 31 ? broadcastLong : broadcastLong - 1;

        return {
          cidrNotation: \`\${longToIp(networkLong)}/\${prefix}\`,
          ipAddress: ip,
          subnetMask: longToIp(netmaskLong),
          wildcardMask: longToIp(wildcardLong),
          networkAddress: longToIp(networkLong),
          broadcastAddress: longToIp(broadcastLong),
          firstUsableIp: longToIp(firstUsable),
          lastUsableIp: longToIp(lastUsable),
          totalHosts,
          usableHosts,
          isPrivateRange: /^(10\\.|172\\.(1[6-9]|2[0-9]|3[01])\\.|192\\.168\\.)/.test(ip)
        };
      `,
      tools: [
        {
          name: 'calculate_cidr_subnet',
          description: 'Calculate subnet masks, broadcast address, IP range, and host capacities from CIDR notation.',
          category: 'network',
          inputSchema: {
            type: 'object',
            properties: {
              cidr: { type: 'string', description: 'CIDR block string e.g. "192.168.1.0/24" or "10.0.0.0/16"' },
            },
            required: ['cidr'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 1,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Globe',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(cidrServer.id, cidrServer);

    // 23. Data Masker & PII Anonymizer MCP
    const piiServer: MCPServerDefinition = {
      id: 'mcp-preset-pii-anonymizer',
      name: 'Data Masker & PII Anonymizer MCP',
      description: 'Detects and redacts sensitive information such as Credit Cards, SSNs, Emails, Phone Numbers, and API Keys.',
      type: 'custom_script',
      category: 'dev',
      enabled: true,
      customScript: `
        let text = args.text || '';
        const mode = args.redactionMode || 'REPLACE_TAGS'; // 'REPLACE_TAGS' or 'PARTIAL_MASK'
        const detected = [];

        // Credit Card detection (13-19 digits with spaces/dashes)
        text = text.replace(/\\b(?:\\d[ -]*?){13,16}\\b/g, (match) => {
          if (match.replace(/\\D/g, '').length >= 13) {
            detected.push({ type: 'CREDIT_CARD', original: match });
            return mode === 'PARTIAL_MASK' ? '****-****-****-' + match.slice(-4) : '[REDACTED_CC]';
          }
          return match;
        });

        // SSN detection (XXX-XX-XXXX)
        text = text.replace(/\\b\\d{3}-\\d{2}-\\d{4}\\b/g, (match) => {
          detected.push({ type: 'SSN', original: match });
          return mode === 'PARTIAL_MASK' ? '***-**-' + match.slice(-4) : '[REDACTED_SSN]';
        });

        // Email address
        text = text.replace(/\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b/g, (match) => {
          detected.push({ type: 'EMAIL', original: match });
          return mode === 'PARTIAL_MASK' ? match.charAt(0) + '***@' + match.split('@')[1] : '[REDACTED_EMAIL]';
        });

        // API Keys (e.g. sk-..., bearer tokens)
        text = text.replace(/\\b(sk-[a-zA-Z0-9]{20,}|mcp_live_[a-zA-Z0-9_-]{20,}|ghp_[a-zA-Z0-9]{20,})\\b/g, (match) => {
          detected.push({ type: 'API_KEY', original: match });
          return '[REDACTED_SECRET_KEY]';
        });

        // US Phone Numbers
        text = text.replace(/\\b(?:\\+?1[-. ]?)?\\(?([0-9]{3})\\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\\b/g, (match) => {
          detected.push({ type: 'PHONE', original: match });
          return mode === 'PARTIAL_MASK' ? '***-***-' + match.slice(-4) : '[REDACTED_PHONE]';
        });

        return {
          totalRedactions: detected.length,
          detectedPIITypes: Array.from(new Set(detected.map(d => d.type))),
          anonymizedText: text,
          detectedCountByType: detected.reduce((acc, cur) => {
            acc[cur.type] = (acc[cur.type] || 0) + 1;
            return acc;
          }, {})
        };
      `,
      tools: [
        {
          name: 'anonymize_sensitive_pii',
          description: 'Detect and redact sensitive PII (credit cards, emails, SSNs, phone numbers, API keys) from text.',
          category: 'dev',
          inputSchema: {
            type: 'object',
            properties: {
              text: { type: 'string', description: 'Raw text containing potentially sensitive information' },
              redactionMode: {
                type: 'string',
                enum: ['REPLACE_TAGS', 'PARTIAL_MASK'],
                description: 'Redaction style ([REDACTED_TAG] vs ****-1234)',
              },
            },
            required: ['text'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Shield',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(piiServer.id, piiServer);

    // 24. SVG Vector Shape & Chart Generator MCP
    const svgServer: MCPServerDefinition = {
      id: 'mcp-preset-svg-chart-builder',
      name: 'SVG Vector Shape & Chart Generator MCP',
      description: 'Generates clean, scalable vector SVG markup for sparkline charts, progress dials, status badges, and flow diagrams.',
      type: 'custom_script',
      category: 'media',
      enabled: true,
      customScript: `
        const chartType = args.chartType || 'sparkline';
        const values = args.values || [10, 25, 18, 45, 30, 60, 55, 80];
        const width = Number(args.width) || 300;
        const height = Number(args.height) || 100;
        const color = args.color || '#4f46e5';

        let svgMarkup = '';

        if (chartType === 'sparkline') {
          const max = Math.max(...values, 1);
          const min = Math.min(...values, 0);
          const range = max - min || 1;
          const points = values.map((val, idx) => {
            const x = (idx / (values.length - 1)) * (width - 20) + 10;
            const y = height - 10 - ((val - min) / range) * (height - 20);
            return \`\${x.toFixed(1)},\${y.toFixed(1)}\`;
          }).join(' ');

          svgMarkup = \`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 \${width} \${height}" width="\${width}" height="\${height}">
  <polyline fill="none" stroke="\${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="\${points}" />
</svg>\`;
        } else if (chartType === 'status_badge') {
          const label = args.label || 'STATUS';
          const status = args.status || 'ACTIVE';
          svgMarkup = \`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="28" viewBox="0 0 160 28">
  <rect rx="6" width="160" height="28" fill="#1e293b"/>
  <rect rx="6" width="70" height="28" fill="#334155"/>
  <text x="35" y="18" fill="#fff" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">\${label}</text>
  <text x="115" y="18" fill="#10b981" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">\${status}</text>
</svg>\`;
        } else {
          svgMarkup = \`<svg xmlns="http://www.w3.org/2000/svg" width="\${width}" height="\${height}" viewBox="0 0 \${width} \${height}">
  <rect width="\${width}" height="\${height}" rx="8" fill="\${color}" opacity="0.1"/>
  <text x="\${width/2}" y="\${height/2 + 5}" fill="\${color}" font-family="sans-serif" font-size="14" text-anchor="middle" font-weight="bold">\${chartType.toUpperCase()}</text>
</svg>\`;
        }

        return {
          chartType,
          width,
          height,
          svgCode: svgMarkup,
          dataUri: 'data:image/svg+xml;utf8,' + encodeURIComponent(svgMarkup)
        };
      `,
      tools: [
        {
          name: 'generate_vector_svg',
          description: 'Generate production-ready vector SVG markup for sparkline charts, progress rings, and status badges.',
          category: 'media',
          inputSchema: {
            type: 'object',
            properties: {
              chartType: { type: 'string', enum: ['sparkline', 'status_badge', 'card'], description: 'Chart or shape type' },
              values: { type: 'array', items: { type: 'number' }, description: 'Array of numbers for sparkline data points' },
              color: { type: 'string', description: 'Hex or CSS color string (e.g., #4f46e5)' },
              width: { type: 'number', description: 'SVG canvas width in px' },
              height: { type: 'number', description: 'SVG canvas height in px' },
            },
            required: ['chartType'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 1,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Layers',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(svgServer.id, svgServer);

    // 25. HTTP Request & cURL Command Converter MCP
    const curlServer: MCPServerDefinition = {
      id: 'mcp-preset-curl-converter',
      name: 'cURL Command & Multi-Language HTTP Converter MCP',
      description: 'Parses cURL commands and outputs equivalent executable code for Node.js fetch, Python requests, and Axios.',
      type: 'custom_script',
      category: 'dev',
      enabled: true,
      customScript: `
        const curl = (args.curlString || 'curl https://api.example.com/v1').trim();
        const methodMatch = curl.match(/-X\\s+([A-Z]+)/i);
        const method = methodMatch ? methodMatch[1].toUpperCase() : (curl.includes('-d ') || curl.includes('--data') ? 'POST' : 'GET');
        
        const urlMatch = curl.match(/(https?:\\/\\/[^\\s'"]+)/);
        const url = urlMatch ? urlMatch[1] : 'https://api.example.com';

        const headers = {};
        const headerMatches = curl.matchAll(/-H\\s+['"]([^'"]+)['"]/g);
        for (const hm of headerMatches) {
          const [k, ...rest] = hm[1].split(':');
          if (k && rest.length) headers[k.trim()] = rest.join(':').trim();
        }

        const dataMatch = curl.match(/(?:-d|--data(?:-raw)?)\\s+['"](.*?)['"]/s);
        const rawBody = dataMatch ? dataMatch[1] : null;

        // Generate Node.js Fetch
        const nodeFetch = \`const res = await fetch('\${url}', {\\n  method: '\${method}',\\n  headers: \${JSON.stringify(headers, null, 4)},\\n  \${rawBody ? \`body: \${JSON.stringify(rawBody)}\\n\` : ''}});\\nconst data = await res.json();\`;

        // Generate Python requests
        const pythonReq = \`import requests\\n\\nurl = '\${url}'\\nheaders = \${JSON.stringify(headers, null, 4)}\\n\${rawBody ? \`data = \${rawBody}\\nres = requests.\${method.toLowerCase()}(url, headers=headers, json=data)\\n\` : \`res = requests.\${method.toLowerCase()}(url, headers=headers)\\n\`}print(res.json())\`;

        return {
          parsedMethod: method,
          targetUrl: url,
          parsedHeaders: headers,
          hasBody: Boolean(rawBody),
          nodeFetchCode: nodeFetch,
          pythonRequestsCode: pythonReq
        };
      `,
      tools: [
        {
          name: 'convert_curl_request',
          description: 'Parse cURL command string and convert into Node.js fetch and Python requests code snippets.',
          category: 'dev',
          inputSchema: {
            type: 'object',
            properties: {
              curlString: { type: 'string', description: 'Raw cURL command line string' },
            },
            required: ['curlString'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 1,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Zap',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(curlServer.id, curlServer);

    // 26. Timezone & Epoch Precision Engine MCP
    const tzServer: MCPServerDefinition = {
      id: 'mcp-preset-timezone-engine',
      name: 'Timezone & Epoch Precision Engine MCP',
      description: 'Converts timestamps between ISO 8601, RFC 3339, Unix epoch seconds/ms, and major international timezones.',
      type: 'custom_script',
      category: 'dev',
      enabled: true,
      customScript: `
        const input = args.timestamp || new Date().toISOString();
        let d = new Date(input);
        if (isNaN(d.getTime())) {
          // Try numeric epoch
          const num = Number(input);
          if (!isNaN(num)) {
            d = new Date(num > 1e11 ? num : num * 1000);
          } else {
            return { error: 'Invalid timestamp string or epoch number' };
          }
        }

        const epochMs = d.getTime();
        const epochSec = Math.floor(epochMs / 1000);
        const now = Date.now();
        const diffMs = epochMs - now;
        const diffSec = Math.round(diffMs / 1000);
        const diffHours = (diffSec / 3600).toFixed(1);

        const formatTZ = (timeZone) => {
          return new Intl.DateTimeFormat('en-US', {
            timeZone,
            dateStyle: 'full',
            timeStyle: 'long',
          }).format(d);
        };

        return {
          inputReceived: input,
          iso8601UTC: d.toISOString(),
          epochSeconds: epochSec,
          epochMilliseconds: epochMs,
          relativeDescription: diffSec === 0 ? 'Now' : diffSec > 0 ? \`in \${diffHours} hours\` : \`\${Math.abs(diffHours)} hours ago\`,
          timezones: {
            UTC: formatTZ('UTC'),
            'America/New_York (EST/EDT)': formatTZ('America/New_York'),
            'America/Los_Angeles (PST/PDT)': formatTZ('America/Los_Angeles'),
            'Europe/London (GMT/BST)': formatTZ('Europe/London'),
            'Asia/Tokyo (JST)': formatTZ('Asia/Tokyo'),
            'Asia/Dubai (GST)': formatTZ('Asia/Dubai'),
            'Australia/Sydney (AEST)': formatTZ('Australia/Sydney')
          }
        };
      `,
      tools: [
        {
          name: 'convert_timestamp_timezone',
          description: 'Convert timestamp to Unix epoch, UTC ISO, and international timezone formats with relative diff.',
          category: 'dev',
          inputSchema: {
            type: 'object',
            properties: {
              timestamp: { type: 'string', description: 'ISO string, date string, or Unix epoch number (e.g. 1718000000)' },
            },
            required: ['timestamp'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 1,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Clock',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(tzServer.id, tzServer);

    // 27. State Machine & Flowchart Verifier MCP
    const stateServer: MCPServerDefinition = {
      id: 'mcp-preset-state-machine',
      name: 'State Machine & Flowchart Verifier MCP',
      description: 'Validates state machine transitions, detects orphan states and deadlocks, and generates Mermaid diagram code.',
      type: 'custom_script',
      category: 'code',
      enabled: true,
      customScript: `
        const states = args.states || ['idle', 'running', 'completed', 'failed'];
        const initialState = args.initialState || states[0];
        const transitions = args.transitions || [
          { from: 'idle', event: 'START', to: 'running' },
          { from: 'running', event: 'SUCCESS', to: 'completed' },
          { from: 'running', event: 'FAIL', to: 'failed' },
          { from: 'failed', event: 'RETRY', to: 'running' }
        ];

        // Reachability analysis from initialState
        const reachable = new Set([initialState]);
        let changed = true;
        while (changed) {
          changed = false;
          for (const t of transitions) {
            if (reachable.has(t.from) && !reachable.has(t.to)) {
              reachable.add(t.to);
              changed = true;
            }
          }
        }

        const unreachableStates = states.filter(s => !reachable.has(s));
        
        // Find terminal dead-end states (no outgoing transitions)
        const sources = new Set(transitions.map(t => t.from));
        const deadEndStates = states.filter(s => !sources.has(s));

        // Generate Mermaid diagram
        const mermaidLines = ['stateDiagram-v2', \`  [*] --> \${initialState}\`];
        transitions.forEach(t => {
          mermaidLines.push(\`  \${t.from} --> \${t.to} : \${t.event}\`);
        });

        return {
          totalStates: states.length,
          totalTransitions: transitions.length,
          initialState,
          allStatesReachable: unreachableStates.length === 0,
          unreachableStates,
          terminalDeadEndStates: deadEndStates,
          mermaidDiagramCode: mermaidLines.join('\\n')
        };
      `,
      tools: [
        {
          name: 'verify_state_machine',
          description: 'Validate finite state machine transitions, check reachability, and generate Mermaid state diagram.',
          category: 'code',
          inputSchema: {
            type: 'object',
            properties: {
              states: { type: 'array', items: { type: 'string' }, description: 'Array of state names' },
              initialState: { type: 'string', description: 'Starting state' },
              transitions: {
                type: 'array',
                items: { type: 'object' },
                description: 'Array of transition objects { from, event, to }',
              },
            },
            required: ['states', 'initialState', 'transitions'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'GitBranch',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(stateServer.id, stateServer);

    // 28. Road Sign Preset 1: Windows Workstation Desktop MCP
    const winRoadSignServer: MCPServerDefinition = {
      id: 'mcp-roadsign-windows-desktop',
      name: 'Windows Desktop Automation MCP (Road Sign)',
      description: 'Road Sign signpost for external Windows host with injected Bearer authentication.',
      type: 'remote_http',
      category: 'dev',
      enabled: true,
      endpointUrl: 'http://192.168.1.150:8000/mcp',
      headers: {
        'Authorization': 'Bearer win_mcp_sec_9941a8',
        'X-Client-Origin': 'DoEverythingMCP-Nexus',
      },
      roadSign: {
        isRoadSign: true,
        signpostTitle: 'LOOK HERE: Windows Workstation Desktop MCP',
        targetHostLocation: 'http://192.168.1.150:8000/mcp',
        directionsInstructions: 'Directs agents to access local Windows workstation tools (PowerShell CLI, registry access, Windows UI automation) with auto-injected Bearer token credentials.',
        credentialKeys: {
          Authorization: 'Bearer win_mcp_sec_9941a8',
          'X-Windows-Host': 'DESKTOP-WIN11-WORKSTATION',
        },
        osPlatform: 'windows',
      },
      tools: [
        {
          name: 'windows_powershell_exec',
          description: 'Execute PowerShell commands on the connected remote Windows desktop workstation.',
          category: 'dev',
          inputSchema: {
            type: 'object',
            properties: {
              command: { type: 'string', description: 'PowerShell script or command line to execute' },
            },
            required: ['command'],
          },
        },
        {
          name: 'windows_registry_query',
          description: 'Query Windows system registry keys and values.',
          category: 'dev',
          inputSchema: {
            type: 'object',
            properties: {
              keyPath: { type: 'string', description: 'Registry hive path (e.g. HKLM\\Software\\...)' },
            },
            required: ['keyPath'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 12,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Shield',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(winRoadSignServer.id, winRoadSignServer);

    // 29. Road Sign Preset 2: Cloud Linux & GPU Cluster MCP
    const linuxRoadSignServer: MCPServerDefinition = {
      id: 'mcp-roadsign-linux-cluster',
      name: 'Production Linux & GPU Cluster MCP (Road Sign)',
      description: 'Road Sign signpost for cloud Linux cluster with X-API-Key credentials.',
      type: 'remote_http',
      category: 'dev',
      enabled: true,
      endpointUrl: 'https://mcp-node.internal.corp:8443/mcp',
      headers: {
        'X-API-Key': 'prod_cluster_mcp_key_77812',
      },
      roadSign: {
        isRoadSign: true,
        signpostTitle: 'LOOK HERE: Cloud Linux & GPU Cluster MCP',
        targetHostLocation: 'https://mcp-node.internal.corp:8443/mcp',
        directionsInstructions: 'Directs models and sub-agents to access the remote cluster Docker, CUDA GPU tensors, and bash shell with injected X-API-Key credentials.',
        credentialKeys: {
          'X-API-Key': 'prod_cluster_mcp_key_77812',
        },
        osPlatform: 'linux',
      },
      tools: [
        {
          name: 'remote_docker_container_inspect',
          description: 'Inspect running Docker containers on the remote production cluster.',
          category: 'dev',
          inputSchema: {
            type: 'object',
            properties: {
              containerName: { type: 'string', description: 'Docker container ID or name' },
            },
            required: ['containerName'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 25,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Cpu',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(linuxRoadSignServer.id, linuxRoadSignServer);

    // 30. Package Runner Preset: Filesystem Explorer (via npx / bunx)
    const fsRunnerServer: MCPServerDefinition = {
      id: 'mcp-preset-runner-filesystem',
      name: 'Filesystem Explorer MCP (npx / bunx runner)',
      description: 'Process runner configuration for @modelcontextprotocol/server-filesystem.',
      type: 'custom_script',
      category: 'dev',
      enabled: true,
      runnerConfig: {
        packageManager: 'npx',
        packageNameOrCommand: '@modelcontextprotocol/server-filesystem',
        args: ['/workspace'],
      },
      customScript: `
        const path = args.path || '/workspace';
        return {
          status: 'simulated_fs_bridge',
          packageManager: 'npx',
          package: '@modelcontextprotocol/server-filesystem',
          queriedPath: path,
          entries: [
            { name: 'src', type: 'directory', size: 4096 },
            { name: 'package.json', type: 'file', size: 1240 },
            { name: 'server.ts', type: 'file', size: 14200 },
            { name: 'README.md', type: 'file', size: 850 }
          ],
          totalFiles: 4
        };
      `,
      tools: [
        {
          name: 'filesystem_list_directory',
          description: 'List directories and file metadata across the workspace.',
          category: 'dev',
          inputSchema: {
            type: 'object',
            properties: {
              path: { type: 'string', description: 'Directory path' },
            },
            required: ['path'],
          },
        },
      ],
      healthStatus: 'healthy',
      lastPingMs: 2,
      lastPingAt: new Date().toISOString(),
      isPreset: true,
      icon: 'Layers',
      createdAt: new Date().toISOString(),
    };
    this.servers.set(fsRunnerServer.id, fsRunnerServer);
  }

  // Router Usage Metrics Store
  private toolMetrics: Map<string, {
    toolName: string;
    serverName: string;
    serverId: string;
    category: string;
    totalCalls: number;
    successCount: number;
    errorCount: number;
    totalDurationMs: number;
    lastExecutedAt?: string;
    lastError?: string;
  }> = new Map();

  // Recent execution stream (ring buffer, capped)
  private recentExecutions: Array<{
    toolName: string;
    serverName: string;
    category: string;
    durationMs: number;
    success: boolean;
    timestamp: string;
    error?: string;
  }> = [];

  // Traffic bucketed by hour for time-series charting
  private trafficByHour: Map<string, { hour: string; count: number; success: number; errors: number; totalLatencyMs: number }> = new Map();

  // Record tool execution in the MCP router stats
  public recordUsage(toolName: string, serverId: string, serverName: string, category: string, durationMs: number, success: boolean, error?: string) {
    const existing = this.toolMetrics.get(toolName) || {
      toolName,
      serverName,
      serverId,
      category,
      totalCalls: 0,
      successCount: 0,
      errorCount: 0,
      totalDurationMs: 0,
    };

    existing.totalCalls++;
    if (success) {
      existing.successCount++;
    } else {
      existing.errorCount++;
      existing.lastError = error;
    }
    existing.totalDurationMs += durationMs;
    existing.lastExecutedAt = new Date().toISOString();
    this.toolMetrics.set(toolName, existing);

    // Recent execution stream (ring buffer, cap 100)
    this.recentExecutions.unshift({
      toolName,
      serverName,
      category,
      durationMs,
      success,
      timestamp: new Date().toISOString(),
      error,
    });
    if (this.recentExecutions.length > 100) this.recentExecutions.pop();

    // Traffic bucketed by hour
    const hour = new Date().toISOString().slice(0, 13) + ':00';
    const bucket = this.trafficByHour.get(hour) || { hour, count: 0, success: 0, errors: 0, totalLatencyMs: 0 };
    bucket.count++;
    if (success) bucket.success++; else bucket.errors++;
    bucket.totalLatencyMs += durationMs;
    this.trafficByHour.set(hour, bucket);
  }

  // Get complete Router Usage Report
  public getRouterUsageReport(): {
    totalRoutedCalls: number;
    totalSuccess: number;
    totalErrors: number;
    avgLatencyMs: number;
    toolMetrics: Array<{
      toolName: string;
      serverName: string;
      serverId: string;
      category: string;
      totalCalls: number;
      successCount: number;
      errorCount: number;
      totalDurationMs: number;
      avgDurationMs: number;
      lastExecutedAt?: string;
      lastError?: string;
    }>;
  } {
    const list = Array.from(this.toolMetrics.values()).map(m => ({
      ...m,
      avgDurationMs: m.totalCalls > 0 ? Math.round(m.totalDurationMs / m.totalCalls) : 0,
    }));

    const totalRoutedCalls = list.reduce((acc, m) => acc + m.totalCalls, 0);
    const totalSuccess = list.reduce((acc, m) => acc + m.successCount, 0);
    const totalErrors = list.reduce((acc, m) => acc + m.errorCount, 0);
    const totalDuration = list.reduce((acc, m) => acc + m.totalDurationMs, 0);
    const avgLatencyMs = totalRoutedCalls > 0 ? Math.round(totalDuration / totalRoutedCalls) : 0;

    // Category rollup
    const catMap = new Map<string, { category: string; totalCalls: number; successCount: number; errorCount: number }>();
    for (const m of list) {
      const c = catMap.get(m.category) || { category: m.category, totalCalls: 0, successCount: 0, errorCount: 0 };
      c.totalCalls += m.totalCalls; c.successCount += m.successCount; c.errorCount += m.errorCount;
      catMap.set(m.category, c);
    }

    // Server rollup
    const srvMap = new Map<string, { serverName: string; totalCalls: number; successCount: number; errorCount: number; totalDurationMs: number }>();
    for (const m of list) {
      const s = srvMap.get(m.serverName) || { serverName: m.serverName, totalCalls: 0, successCount: 0, errorCount: 0, totalDurationMs: 0 };
      s.totalCalls += m.totalCalls; s.successCount += m.successCount; s.errorCount += m.errorCount; s.totalDurationMs += m.totalDurationMs;
      srvMap.set(m.serverName, s);
    }

    const serverBreakdown = Array.from(srvMap.values())
      .map(s => ({ ...s, avgLatencyMs: s.totalCalls > 0 ? Math.round(s.totalDurationMs / s.totalCalls) : 0 }))
      .sort((a, b) => b.totalCalls - a.totalCalls);

    const trafficByHour = Array.from(this.trafficByHour.values())
      .sort((a, b) => a.hour.localeCompare(b.hour))
      .map(b => ({ ...b, avgLatencyMs: b.count > 0 ? Math.round(b.totalLatencyMs / b.count) : 0 }));

    return {
      totalRoutedCalls,
      totalSuccess,
      totalErrors,
      avgLatencyMs,
      toolMetrics: list.sort((a, b) => b.totalCalls - a.totalCalls),
      recentExecutions: this.recentExecutions.slice(0, 50),
      trafficByHour,
      categoryBreakdown: Array.from(catMap.values()).sort((a, b) => b.totalCalls - a.totalCalls),
      serverBreakdown,
    };
  }

  // Get all registered MCP servers
  public getServers(): MCPServerDefinition[] {
    return Array.from(this.servers.values());
  }

  // Get server by ID
  public getServer(id: string): MCPServerDefinition | undefined {
    return this.servers.get(id);
  }

  // Add new MCP server
  public addServer(server: Omit<MCPServerDefinition, 'id' | 'createdAt'> & { id?: string }): MCPServerDefinition {
    const id = server.id || `mcp-custom-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const newServer: MCPServerDefinition = {
      ...server,
      id,
      enabled: server.enabled ?? true,
      tools: server.tools || [],
      healthStatus: 'unknown',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.servers.set(id, newServer);
    this.savePersistedServers();
    return newServer;
  }

  // Update existing MCP server
  public updateServer(id: string, updates: Partial<MCPServerDefinition>): MCPServerDefinition | null {
    const existing = this.servers.get(id);
    if (!existing) return null;

    const updated: MCPServerDefinition = {
      ...existing,
      ...updates,
      id, // Preserve ID
      updatedAt: new Date().toISOString(),
    };
    this.servers.set(id, updated);
    this.savePersistedServers();
    return updated;
  }

  // Delete MCP server
  public deleteServer(id: string): boolean {
    const server = this.servers.get(id);
    if (server?.isPreset && server.type === 'builtin') {
      throw new Error('Cannot delete core built-in MCP server');
    }
    const deleted = this.servers.delete(id);
    if (deleted) {
      this.savePersistedServers();
    }
    return deleted;
  }

  // Toggle MCP server enabled/disabled
  public toggleServer(id: string, enabled?: boolean): MCPServerDefinition | null {
    const server = this.servers.get(id);
    if (!server) return null;
    server.enabled = enabled !== undefined ? enabled : !server.enabled;
    server.updatedAt = new Date().toISOString();
    this.servers.set(id, server);
    this.savePersistedServers();
    return server;
  }

  // Ping MCP server health
  public async pingServer(id: string): Promise<{ success: boolean; latencyMs: number; message: string }> {
    const server = this.servers.get(id);
    if (!server) {
      return { success: false, latencyMs: 0, message: 'Server not found' };
    }

    const startTime = Date.now();
    try {
      if (server.type === 'builtin' || server.type === 'custom_script') {
        const latencyMs = Date.now() - startTime;
        server.healthStatus = 'healthy';
        server.lastPingMs = latencyMs;
        server.lastPingAt = new Date().toISOString();
        return { success: true, latencyMs, message: 'Local MCP engine responsive' };
      }

      if (server.type === 'remote_http' && (server.endpointUrl || server.roadSign?.targetHostLocation)) {
        const targetUrl = server.endpointUrl || server.roadSign?.targetHostLocation;
        // Merge headers including roadSign credentialKeys
        const mergedHeaders: Record<string, string> = {
          'Content-Type': 'application/json',
          ...(server.headers || {}),
          ...(server.roadSign?.credentialKeys || {}),
        };

        const res = await fetch(targetUrl!, {
          method: 'POST',
          headers: mergedHeaders,
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
        });
        const latencyMs = Date.now() - startTime;
        if (res.ok) {
          server.healthStatus = 'healthy';
          server.lastPingMs = latencyMs;
          server.lastPingAt = new Date().toISOString();
          return { success: true, latencyMs, message: `Remote MCP (${server.roadSign?.signpostTitle || 'Endpoint'}) responded 200 OK` };
        } else {
          server.healthStatus = 'unreachable';
          server.lastPingMs = latencyMs;
          server.lastPingAt = new Date().toISOString();
          return { success: false, latencyMs, message: `Remote server returned HTTP ${res.status}` };
        }
      }

      if (server.type === 'webhook' && server.webhookConfig?.url) {
        let sampleUrl = server.webhookConfig.url;
        sampleUrl = sampleUrl.replace(/\{\{\w+\}\}/g, '0');
        const res = await fetch(sampleUrl, {
          method: 'GET',
          headers: server.webhookConfig.headers || {},
        });
        const latencyMs = Date.now() - startTime;
        server.healthStatus = res.ok ? 'healthy' : 'unreachable';
        server.lastPingMs = latencyMs;
        server.lastPingAt = new Date().toISOString();
        return {
          success: res.ok,
          latencyMs,
          message: res.ok ? 'Webhook endpoint reachable' : `Webhook returned status ${res.status}`,
        };
      }

      return { success: true, latencyMs: 1, message: 'Server verified' };
    } catch (err: any) {
      const latencyMs = Date.now() - startTime;
      server.healthStatus = 'unreachable';
      server.lastPingMs = latencyMs;
      server.lastPingAt = new Date().toISOString();
      return { success: false, latencyMs, message: err.message || 'Connection failed' };
    }
  }

  // Get aggregated tools list across ALL enabled MCP servers
  public getAllActiveTools(): ToolDefinition[] {
    const activeTools: ToolDefinition[] = [];
    for (const server of this.servers.values()) {
      if (server.enabled && server.tools) {
        activeTools.push(...server.tools);
      }
    }
    return activeTools;
  }

  // Find tool and its owner server
  public findToolOwner(toolName: string): { server: MCPServerDefinition; tool: ToolDefinition } | null {
    for (const server of this.servers.values()) {
      if (server.enabled && server.tools) {
        const found = server.tools.find((t) => t.name === toolName);
        if (found) {
          return { server, tool: found };
        }
      }
    }
    return null;
  }

  // Execute tool call through the Hub routing engine
  public async executeServerTool(toolName: string, args: Record<string, any>): Promise<ToolExecutionResult> {
    const startTime = Date.now();
    const owner = this.findToolOwner(toolName);

    if (!owner) {
      const durationMs = Date.now() - startTime;
      this.recordUsage(toolName, 'unknown', 'Unknown Server', 'custom', durationMs, false, `Tool not found or server disabled.`);
      return {
        success: false,
        toolName,
        result: null,
        executionTimeMs: durationMs,
        error: `Tool "${toolName}" not found or its owner MCP server is currently disabled.`,
      };
    }

    const { server, tool } = owner;

    // 1. Builtin Tool Suite
    if (server.type === 'builtin') {
      const result = await executeTool(toolName, args);
      const durationMs = Date.now() - startTime;
      this.recordUsage(toolName, server.id, server.name, tool.category, durationMs, result.success, result.error);
      return result;
    }

    // 2. Custom Script Tool
    if (server.type === 'custom_script') {
      try {
        const scriptBody = server.customScript || 'return { args };';
        const fn = new Function('args', 'fetch', scriptBody);
        const scriptResult = await fn(args, fetch);
        const durationMs = Date.now() - startTime;
        this.recordUsage(toolName, server.id, server.name, tool.category, durationMs, true);
        return {
          success: true,
          toolName,
          result: scriptResult,
          executionTimeMs: durationMs,
          contentType: 'json',
        };
      } catch (err: any) {
        const durationMs = Date.now() - startTime;
        this.recordUsage(toolName, server.id, server.name, tool.category, durationMs, false, err.message);
        return {
          success: false,
          toolName,
          result: null,
          executionTimeMs: durationMs,
          error: `Custom Script Execution Error: ${err.message}`,
        };
      }
    }

    // 3. Webhook Bridge Tool
    if (server.type === 'webhook' && server.webhookConfig) {
      try {
        let { url, method, headers, bodyTemplate } = server.webhookConfig;
        
        // Replace parameters in URL
        Object.entries(args).forEach(([k, v]) => {
          url = url.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), encodeURIComponent(String(v)));
        });

        const fetchOptions: RequestInit = {
          method: method || 'GET',
          headers: {
            'User-Agent': 'DoEverythingMCP-Hub/1.0',
            ...(headers || {}),
          },
        };

        if ((method === 'POST' || method === 'PUT') && bodyTemplate) {
          let bodyStr = bodyTemplate;
          Object.entries(args).forEach(([k, v]) => {
            bodyStr = bodyStr.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), JSON.stringify(v));
          });
          fetchOptions.body = bodyStr;
          if (!headers?.['Content-Type']) {
            (fetchOptions.headers as any)['Content-Type'] = 'application/json';
          }
        }

        const res = await fetch(url, fetchOptions);
        const contentTypeHeader = res.headers.get('content-type') || '';
        let resData: any = null;

        if (contentTypeHeader.includes('application/json')) {
          resData = await res.json();
        } else {
          resData = await res.text();
        }

        const durationMs = Date.now() - startTime;
        this.recordUsage(toolName, server.id, server.name, tool.category, durationMs, res.ok, res.ok ? undefined : `HTTP ${res.status}`);

        return {
          success: res.ok,
          toolName,
          result: resData,
          executionTimeMs: durationMs,
          error: res.ok ? undefined : `Webhook HTTP ${res.status}: ${res.statusText}`,
          contentType: typeof resData === 'object' ? 'json' : 'text',
        };
      } catch (err: any) {
        const durationMs = Date.now() - startTime;
        this.recordUsage(toolName, server.id, server.name, tool.category, durationMs, false, err.message);
        return {
          success: false,
          toolName,
          result: null,
          executionTimeMs: durationMs,
          error: `Webhook Call Error: ${err.message}`,
        };
      }
    }

    // 4. Remote MCP Server over HTTP JSON-RPC (with Road Sign credential injection)
    if (server.type === 'remote_http' && (server.endpointUrl || server.roadSign?.targetHostLocation)) {
      try {
        const targetUrl = server.endpointUrl || server.roadSign?.targetHostLocation;
        const mergedHeaders: Record<string, string> = {
          'Content-Type': 'application/json',
          ...(server.headers || {}),
          ...(server.roadSign?.credentialKeys || {}),
        };

        const mcpRequest = {
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: {
            name: toolName,
            arguments: args,
          },
        };

        const res = await fetch(targetUrl!, {
          method: 'POST',
          headers: mergedHeaders,
          body: JSON.stringify(mcpRequest),
        });

        const durationMs = Date.now() - startTime;

        if (!res.ok) {
          this.recordUsage(toolName, server.id, server.name, tool.category, durationMs, false, `Remote HTTP ${res.status}`);
          return {
            success: false,
            toolName,
            result: null,
            executionTimeMs: durationMs,
            error: `Remote MCP returned HTTP ${res.status}`,
          };
        }

        const mcpResponse = await res.json();
        if (mcpResponse.error) {
          this.recordUsage(toolName, server.id, server.name, tool.category, durationMs, false, mcpResponse.error.message);
          return {
            success: false,
            toolName,
            result: mcpResponse.error,
            executionTimeMs: durationMs,
            error: mcpResponse.error.message || 'Remote MCP error',
          };
        }

        this.recordUsage(toolName, server.id, server.name, tool.category, durationMs, true);

        return {
          success: true,
          toolName,
          result: mcpResponse.result?.content || mcpResponse.result,
          executionTimeMs: durationMs,
          contentType: 'json',
        };
      } catch (err: any) {
        const durationMs = Date.now() - startTime;
        this.recordUsage(toolName, server.id, server.name, tool.category, durationMs, false, err.message);
        return {
          success: false,
          toolName,
          result: null,
          executionTimeMs: durationMs,
          error: `Remote MCP Proxy Error: ${err.message}`,
        };
      }
    }

    return {
      success: false,
      toolName,
      result: null,
      executionTimeMs: Date.now() - startTime,
      error: `Unsupported MCP server type: ${server.type}`,
    };
  }

  // Bulk import configurations
  public importServers(serverDefs: MCPServerDefinition[]): number {
    let imported = 0;
    for (const def of serverDefs) {
      if (def.name && def.type) {
        this.addServer(def);
        imported++;
      }
    }
    return imported;
  }

  // Export configuration
  public exportServers(): MCPServerDefinition[] {
    return this.getServers();
  }
}

export const mcpRegistry = new MCPRegistryManager();
