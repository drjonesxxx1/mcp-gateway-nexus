import React, { useState, useEffect } from 'react';
import { GitBranch, Play, Plus, Trash2, ArrowRight, CheckCircle2, AlertCircle, RefreshCw, Layers, Code, Zap } from 'lucide-react';

interface WorkflowStep {
  stepId: string;
  name: string;
  toolName: string;
  argsTemplate: Record<string, any>;
}

interface MCPWorkflow {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  steps: WorkflowStep[];
  createdAt: string;
  lastExecution?: {
    executedAt: string;
    durationMs: number;
    success: boolean;
    stepResults: Record<string, any>;
  };
}

export const WorkflowsTab: React.FC = () => {
  const [workflows, setWorkflows] = useState<MCPWorkflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [inputsJson, setInputsJson] = useState<Record<string, string>>({});
  const [executionResult, setExecutionResult] = useState<any | null>(null);

  // Derive example input keys from a workflow's {{input.X}} references.
  const extractInputKeys = (wf: MCPWorkflow): string[] => {
    const keys = new Set<string>();
    for (const step of wf.steps) {
      const raw = JSON.stringify(step.argsTemplate);
      const re = /\{\{input\.([a-zA-Z0-9_]+)\}\}/g;
      let m;
      while ((m = re.exec(raw)) !== null) keys.add(m[1]);
    }
    return Array.from(keys);
  };

  const defaultInputFor = (wf: MCPWorkflow): string => {
    const keys = extractInputKeys(wf);
    if (keys.length === 0) return '{}';
    const obj: Record<string, string> = {};
    for (const k of keys) obj[k] = '';
    return JSON.stringify(obj, null, 2);
  };

  const fetchWorkflows = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/mcp/workflows');
      if (res.ok) {
        const data = await res.json();
        setWorkflows(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, []);

  const handleExecute = async (wfId: string) => {
    setExecutingId(wfId);
    setExecutionResult(null);

    let inputObj = {};
    try {
      const rawInput = inputsJson[wfId] || '{}';
      inputObj = JSON.parse(rawInput);
    } catch (e) {
      alert('Invalid JSON in pipeline input arguments');
      setExecutingId(null);
      return;
    }

    try {
      const res = await fetch(`/api/v1/mcp/workflows/${wfId}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inputObj),
      });
      const data = await res.json();
      setExecutionResult({ wfId, data });
      fetchWorkflows();
    } catch (e: any) {
      setExecutionResult({ wfId, data: { success: false, error: e.message } });
    } finally {
      setExecutingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-3">
            <GitBranch className="h-3.5 w-3.5" />
            <span>MCP Tool Sequence Engine</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Multi-Tool Workflows & Pipelines</h2>
          <p className="mt-2 text-slate-300 text-sm leading-relaxed">
            Compose multiple MCP tools into automated sequential pipelines. Output variables from prior steps (e.g. <code className="text-amber-300 font-mono text-xs">{`{{step1.result.markdown}}`}</code>) pass seamlessly into downstream tool parameters.
          </p>
        </div>
      </div>

      {/* Workflows List */}
      <div className="space-y-6">
        {loading ? (
          <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-indigo-600" />
            <span>Loading MCP Pipelines...</span>
          </div>
        ) : workflows.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
            <GitBranch className="h-8 w-8 mx-auto mb-2 text-slate-400" />
            <p className="font-semibold text-slate-700">No active pipelines created yet</p>
          </div>
        ) : (
          workflows.map((wf) => (
            <div key={wf.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 font-mono">
                      {wf.steps.length} Steps
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">{wf.name}</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{wf.description}</p>
                </div>

                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => handleExecute(wf.id)}
                    disabled={executingId === wf.id}
                    className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50"
                  >
                    {executingId === wf.id ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Executing Pipeline...</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-current" />
                        <span>Run Pipeline</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Visual Pipeline Flow */}
              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wider">Pipeline Flow Diagram</h4>
                <div className="flex flex-col md:flex-row items-center gap-3 overflow-x-auto pb-2">
                  <div className="bg-slate-100 rounded-xl p-3 border border-slate-200 text-xs w-full md:w-48 shrink-0">
                    <span className="font-semibold text-slate-700 block">0. Initial Input</span>
                    <span className="text-[10px] text-slate-500 font-mono block mt-1">{`{{input.url}}`}</span>
                  </div>

                  {wf.steps.map((step, idx) => (
                    <React.Fragment key={step.stepId}>
                      <ArrowRight className="h-4 w-4 text-slate-400 shrink-0 hidden md:block" />
                      <div className="bg-indigo-50/70 rounded-xl p-3 border border-indigo-200 text-xs w-full md:w-60 shrink-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-indigo-900">Step {idx + 1}: {step.name}</span>
                          <span className="text-[10px] font-mono bg-indigo-200/60 text-indigo-800 px-1.5 py-0.5 rounded">
                            {step.toolName}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-600 font-mono overflow-hidden text-ellipsis whitespace-nowrap">
                          {JSON.stringify(step.argsTemplate)}
                        </div>
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Input Args & Runner */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
                <label className="block text-xs font-semibold text-slate-700">Pipeline Input JSON Arguments:</label>
                <input
                  type="text"
                  value={inputsJson[wf.id] ?? defaultInputFor(wf)}
                  onChange={(e) => setInputsJson({ ...inputsJson, [wf.id]: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2.5 font-mono text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Execution Result */}
              {executionResult && executionResult.wfId === wf.id && (
                <div className="bg-slate-900 rounded-xl p-4 text-slate-100 font-mono text-xs space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-indigo-400 font-bold">Execution Output (Duration: {executionResult.data.durationMs}ms):</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] ${executionResult.data.success ? 'bg-emerald-900 text-emerald-300' : 'bg-red-900 text-red-300'}`}>
                      {executionResult.data.success ? 'SUCCESS' : 'FAILED'}
                    </span>
                  </div>
                  <pre className="whitespace-pre-wrap text-emerald-300 max-h-60 overflow-y-auto">
                    {JSON.stringify(executionResult.data, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
