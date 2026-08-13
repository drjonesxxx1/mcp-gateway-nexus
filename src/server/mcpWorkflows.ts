import { mcpRegistry } from './mcpRegistry.js';
import { ToolExecutionResult } from '../types.js';

export interface WorkflowStep {
  stepId: string;
  name: string;
  toolName: string;
  // Arguments mapping template: e.g. { "url": "{{input.url}}", "text": "{{step1.result.markdown}}" }
  argsTemplate: Record<string, any>;
}

export interface MCPWorkflow {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  steps: WorkflowStep[];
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

  constructor() {
    this.initializePresets();
  }

  private initializePresets() {
    const sampleWorkflow: MCPWorkflow = {
      id: 'wf-preset-summarize-slack',
      name: 'Web Scrape & Sentiment Pipeline',
      description: 'Scrapes HTML from target URL, converts to markdown, then extracts top keywords and text sentiment.',
      enabled: true,
      steps: [
        {
          stepId: 'step1',
          name: 'Fetch Web Content',
          toolName: 'web_scrape_markdown',
          argsTemplate: {
            url: '{{input.url}}',
          },
        },
        {
          stepId: 'step2',
          name: 'Analyze Sentiment & Keywords',
          toolName: 'extract_text_keywords_mcp',
          argsTemplate: {
            text: '{{step1.result.markdown}}',
          },
        },
      ],
      createdAt: new Date().toISOString(),
    };
    this.workflows.set(sampleWorkflow.id, sampleWorkflow);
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
    return updated;
  }

  public deleteWorkflow(id: string): boolean {
    return this.workflows.delete(id);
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
      // Interpolate arguments template from contextData
      const resolvedArgs = this.resolveArgsTemplate(step.argsTemplate, contextData);

      // Execute tool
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
    // Exact match e.g. "{{step1.result.markdown}}"
    const exactMatch = str.match(/^\{\{([a-zA-Z0-9_.]+)\}\}$/);
    if (exactMatch) {
      const path = exactMatch[1];
      return this.getValueByPath(context, path);
    }

    // Partial string match e.g. "Result is {{step1.result.title}}"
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
