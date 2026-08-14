import fs from 'fs';
import path from 'path';
import { mcpRegistry } from './mcpRegistry.js';
import { ToolExecutionResult } from '../types.js';

export interface WorkflowStep {
  stepId: string;
  name: string;
  toolName: string;
  // Arguments mapping template: e.g. { "url": "{{input.url}}", "text": "{{step1.result}}" }
  argsTemplate: Record<string, any>;
}

export interface MCPWorkflow {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  steps: WorkflowStep[];
  isPreset?: boolean;
  createdAt: string;
  updatedAt?: string;
  lastExecution?: {
    executedAt: string;
    durationMs: number;
    success: boolean;
    stepResults: Record<string, any>;
  };
}

class MCPWorkflowManager {
  private workflows: Map<string, MCPWorkflow> = new Map();
  private persistenceFilePath: string;

  constructor() {
    this.persistenceFilePath = path.join(process.cwd(), 'data', 'workflows_persistence.json');
    this.initializePresets();
    this.loadPersistedWorkflows();
  }

  private ensureDataDir() {
    const dir = path.dirname(this.persistenceFilePath);
    if (!fs.existsSync(dir)) {
      try {
        fs.mkdirSync(dir, { recursive: true });
      } catch (err) {
        console.error('[Workflows] Failed to create data dir:', err);
      }
    }
  }

  private loadPersistedWorkflows() {
    try {
      if (fs.existsSync(this.persistenceFilePath)) {
        const raw = fs.readFileSync(this.persistenceFilePath, 'utf-8');
        const data = JSON.parse(raw);
        if (Array.isArray(data)) {
          for (const wf of data) {
            if (wf && wf.id) {
              // Presets: keep code definition (source of truth) but restore enabled + lastExecution
              const existing = this.workflows.get(wf.id);
              if (existing && wf.isPreset) {
                existing.enabled = wf.enabled ?? existing.enabled;
                existing.lastExecution = wf.lastExecution;
              } else {
                this.workflows.set(wf.id, wf);
              }
            }
          }
          console.log(`[Workflows] Restored ${data.length} persisted workflow(s).`);
        }
      }
    } catch (err) {
      console.warn('[Workflows] Could not load persisted workflows, using presets:', err);
    }
  }

  private savePersistedWorkflows() {
    try {
      this.ensureDataDir();
      const all = Array.from(this.workflows.values());
      fs.writeFileSync(this.persistenceFilePath, JSON.stringify(all, null, 2), 'utf-8');
    } catch (err) {
      console.error('[Workflows] Error saving workflows:', err);
    }
  }

  private initializePresets() {
    const now = () => new Date().toISOString();
    const presets: Omit<MCPWorkflow, 'id' | 'createdAt'>[] = [
      {
        name: 'Web Scrape → AI Summary',
        description: 'Fetches a page, extracts clean markdown, then summarizes it with the local LLM.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Fetch Web Content', toolName: 'web_scrape_markdown', argsTemplate: { url: '{{input.url}}' } },
          { stepId: 'step2', name: 'Summarize', toolName: 'text_summarize_classify', argsTemplate: { text: '{{step1.result}}', task: 'summarize' } },
        ],
      },
      {
        name: 'Web Scrape → Sentiment & Keywords',
        description: 'Fetches a page then extracts key takeaways, sentiment, and entities.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Fetch Web Content', toolName: 'web_scrape_markdown', argsTemplate: { url: '{{input.url}}' } },
          { stepId: 'step2', name: 'Analyze', toolName: 'text_summarize_classify', argsTemplate: { text: '{{step1.result}}', task: 'all' } },
        ],
      },
      {
        name: 'Search → Summarize → Remember',
        description: 'Runs a web search, summarizes the synthesis, and stores it in the memory vault.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Search', toolName: 'web_search_gemini', argsTemplate: { query: '{{input.query}}' } },
          { stepId: 'step2', name: 'Summarize', toolName: 'text_summarize_classify', argsTemplate: { text: '{{step1.result}}', task: 'all' } },
          { stepId: 'step3', name: 'Store Memory', toolName: 'memory_store_set', argsTemplate: { key: '{{input.memoryKey}}', value: '{{step2.result}}', tags: ['research', 'workflow'] } },
        ],
      },
      {
        name: 'API Fetch → Convert → Archive',
        description: 'GETs a JSON API, converts it to another format, and archives it to memory.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Fetch API', toolName: 'http_client', argsTemplate: { url: '{{input.url}}', method: 'GET' } },
          { stepId: 'step2', name: 'Convert Format', toolName: 'data_converter', argsTemplate: { data: '{{step1.result}}', fromFormat: 'json', toFormat: '{{input.toFormat}}' } },
          { stepId: 'step3', name: 'Archive', toolName: 'memory_store_set', argsTemplate: { key: '{{input.memoryKey}}', value: '{{step2.result}}' } },
        ],
      },
      {
        name: 'Encode → Hash Fingerprint',
        description: 'Base64-encodes text then produces a SHA-256 hash of the encoded value.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Base64 Encode', toolName: 'encoder_decoder', argsTemplate: { input: '{{input.text}}', action: 'base64_encode' } },
          { stepId: 'step2', name: 'SHA-256 Hash', toolName: 'crypto_hash_generator', argsTemplate: { input: '{{step1.result}}', algorithm: 'sha256' } },
        ],
      },
      {
        name: 'JSON → YAML → Stored Config',
        description: 'Converts a JSON payload to YAML and stores it as a config in memory.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Convert to YAML', toolName: 'data_converter', argsTemplate: { data: '{{input.json}}', fromFormat: 'json', toFormat: 'yaml' } },
          { stepId: 'step2', name: 'Store Config', toolName: 'memory_store_set', argsTemplate: { key: '{{input.key}}', value: '{{step1.result}}', tags: ['config'] } },
        ],
      },
      {
        name: 'Regex Extract → Convert → Store',
        description: 'Extracts matches with a regex, converts the result set, and saves it.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Extract Matches', toolName: 'regex_tester', argsTemplate: { pattern: '{{input.pattern}}', text: '{{input.text}}', flags: 'g' } },
          { stepId: 'step2', name: 'Convert to JSON', toolName: 'data_converter', argsTemplate: { data: '{{step1.result}}', fromFormat: 'json', toFormat: 'json' } },
          { stepId: 'step3', name: 'Store', toolName: 'memory_store_set', argsTemplate: { key: '{{input.key}}', value: '{{step2.result}}' } },
        ],
      },
      {
        name: 'Math Evaluate → Store Result',
        description: 'Evaluates a math expression or stats set and saves the answer to memory.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Evaluate', toolName: 'math_evaluator', argsTemplate: { operation: '{{input.operation}}', expression: '{{input.expression}}' } },
          { stepId: 'step2', name: 'Store', toolName: 'memory_store_set', argsTemplate: { key: '{{input.key}}', value: '{{step1.result}}' } },
        ],
      },
      {
        name: 'URL Parse → QR Code',
        description: 'Parses and validates a URL, then renders it as a QR code.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Parse URL', toolName: 'network_utilities', argsTemplate: { action: 'parse_url', target: '{{input.url}}' } },
          { stepId: 'step2', name: 'Generate QR', toolName: 'qr_barcode_generator', argsTemplate: { text: '{{input.url}}', type: 'qr' } },
        ],
      },
      {
        name: 'Cron → Explain → Remember',
        description: 'Validates a cron expression, explains it in plain English, and saves the schedule.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Explain Cron', toolName: 'cron_calculator', argsTemplate: { expression: '{{input.expression}}' } },
          { stepId: 'step2', name: 'Store Schedule', toolName: 'memory_store_set', argsTemplate: { key: '{{input.key}}', value: '{{step1.result}}' } },
        ],
      },
      {
        name: 'Hash → URL Encode',
        description: 'Generates a SHA-256 hash then URL-encodes it for safe transport.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Hash', toolName: 'crypto_hash_generator', argsTemplate: { input: '{{input.text}}', algorithm: 'sha256' } },
          { stepId: 'step2', name: 'URL Encode', toolName: 'encoder_decoder', argsTemplate: { input: '{{step1.result}}', action: 'url_encode' } },
        ],
      },
      {
        name: 'Search → Store Memory',
        description: 'Runs a web search and stores the raw synthesis directly into the memory vault.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Search', toolName: 'web_search_gemini', argsTemplate: { query: '{{input.query}}' } },
          { stepId: 'step2', name: 'Store', toolName: 'memory_store_set', argsTemplate: { key: '{{input.key}}', value: '{{step1.result}}' } },
        ],
      },
      {
        name: 'Convert JSON → QR Code',
        description: 'Converts a JSON payload to a query string and encodes it as a QR code.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'Convert to Query String', toolName: 'data_converter', argsTemplate: { data: '{{input.json}}', fromFormat: 'json', toFormat: 'query_string' } },
          { stepId: 'step2', name: 'Generate QR', toolName: 'qr_barcode_generator', argsTemplate: { text: '{{step1.result}}', type: 'qr' } },
        ],
      },
      {
        name: 'Encode → Hash → Remember',
        description: 'URL-encodes input, hashes it, and persists the final fingerprint to memory.',
        enabled: true,
        isPreset: true,
        steps: [
          { stepId: 'step1', name: 'URL Encode', toolName: 'encoder_decoder', argsTemplate: { input: '{{input.text}}', action: 'url_encode' } },
          { stepId: 'step2', name: 'Hash', toolName: 'crypto_hash_generator', argsTemplate: { input: '{{step1.result}}', algorithm: 'sha256' } },
          { stepId: 'step3', name: 'Store', toolName: 'memory_store_set', argsTemplate: { key: '{{input.key}}', value: '{{step2.result}}' } },
        ],
      },
    ];

    for (const p of presets) {
      const id = `wf-preset-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 48)}`;
      this.workflows.set(id, {
        ...p,
        id,
        createdAt: now(),
      });
    }
  }

  public getWorkflows(): MCPWorkflow[] {
    return Array.from(this.workflows.values());
  }

  public getWorkflow(id: string): MCPWorkflow | undefined {
    return this.workflows.get(id);
  }

  public createWorkflow(wf: Omit<MCPWorkflow, 'id' | 'createdAt'>): MCPWorkflow {
    const id = `wf-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const newWf: MCPWorkflow = {
      ...wf,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.workflows.set(id, newWf);
    this.savePersistedWorkflows();
    return newWf;
  }

  public updateWorkflow(id: string, updates: Partial<MCPWorkflow>): MCPWorkflow | null {
    const existing = this.workflows.get(id);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    this.workflows.set(id, updated);
    this.savePersistedWorkflows();
    return updated;
  }

  public deleteWorkflow(id: string): boolean {
    const deleted = this.workflows.delete(id);
    if (deleted) this.savePersistedWorkflows();
    return deleted;
  }

  public async executeWorkflow(id: string, initialInputs: Record<string, any>): Promise<{
    success: boolean;
    durationMs: number;
    stepResults: Record<string, ToolExecutionResult>;
    finalOutput: any;
    error?: string;
  }> {
    const startTime = Date.now();
    const wf = this.workflows.get(id);
    if (!wf) {
      return {
        success: false,
        durationMs: 0,
        stepResults: {},
        finalOutput: null,
        error: `Workflow "${id}" not found`,
      };
    }

    const stepResults: Record<string, ToolExecutionResult> = {};
    const contextData: Record<string, any> = { input: initialInputs };

    for (const step of wf.steps) {
      const resolvedArgs = this.resolveArgsTemplate(step.argsTemplate, contextData);
      const execRes = await mcpRegistry.executeServerTool(step.toolName, resolvedArgs);
      stepResults[step.stepId] = execRes;
      contextData[step.stepId] = execRes;

      if (!execRes.success) {
        const durationMs = Date.now() - startTime;
        wf.lastExecution = {
          executedAt: new Date().toISOString(),
          durationMs,
          success: false,
          stepResults,
        };
        this.savePersistedWorkflows();
        return {
          success: false,
          durationMs,
          stepResults,
          finalOutput: null,
          error: `Pipeline failed at step "${step.name}" (${step.toolName}): ${execRes.error}`,
        };
      }
    }

    const durationMs = Date.now() - startTime;
    const lastStepId = wf.steps[wf.steps.length - 1]?.stepId;
    const finalOutput = lastStepId ? stepResults[lastStepId]?.result : contextData;

    wf.lastExecution = {
      executedAt: new Date().toISOString(),
      durationMs,
      success: true,
      stepResults,
    };
    this.savePersistedWorkflows();

    return {
      success: true,
      durationMs,
      stepResults,
      finalOutput,
    };
  }

  private resolveArgsTemplate(template: Record<string, any>, context: Record<string, any>): Record<string, any> {
    const resolved: Record<string, any> = {};

    for (const [key, val] of Object.entries(template)) {
      if (typeof val === 'string') {
        resolved[key] = this.interpolateString(val, context);
      } else if (typeof val === 'object' && val !== null) {
        resolved[key] = this.resolveArgsTemplate(val, context);
      } else {
        resolved[key] = val;
      }
    }

    return resolved;
  }

  private interpolateString(str: string, context: Record<string, any>): any {
    // Exact match e.g. "{{step1.result}}"
    const exactMatch = str.match(/^\{\{([a-zA-Z0-9_.]+)\}\}$/);
    if (exactMatch) {
      const path = exactMatch[1];
      return this.getValueByPath(context, path);
    }

    // Partial string match e.g. "Result is {{step1.result}}"
    return str.replace(/\{\{([a-zA-Z0-9_.]+)\}\}/g, (_, path) => {
      const v = this.getValueByPath(context, path);
      if (v === undefined || v === null) return '';
      if (typeof v === 'object') return JSON.stringify(v);
      return String(v);
    });
  }

  private getValueByPath(obj: any, pathStr: string): any {
    const parts = pathStr.split('.');
    let curr = obj;
    for (const p of parts) {
      if (curr === undefined || curr === null) return undefined;
      curr = curr[p];
    }
    return curr;
  }
}

export const mcpWorkflowManager = new MCPWorkflowManager();
