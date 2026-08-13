import React, { useState } from 'react';
import { Sparkles, Play, Plus, Code, CheckCircle, AlertCircle, ArrowRight, Zap, RefreshCw, Layers } from 'lucide-react';
import { MCPServerDefinition } from '../types';

interface AIToolStudioTabProps {
  onRegisterServer: (server: Omit<MCPServerDefinition, 'id' | 'createdAt'>) => Promise<void>;
  onNavigateToHub: () => void;
}

export const AIToolStudioTab: React.FC<AIToolStudioTabProps> = ({ onRegisterServer, onNavigateToHub }) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<any | null>(null);
  const [testArgs, setTestArgs] = useState<string>('{}');
  const [testResult, setTestResult] = useState<any | null>(null);
  const [testLoading, setTestLoading] = useState(false);
  const [registeredSuccess, setRegisteredSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const samplePrompts = [
    'Create an MCP tool that fetches live crypto prices from CoinGecko API for a given coin ID',
    'Build an MCP tool that parses raw cURL command headers and outputs formatted JSON',
    'Create a text summarize and word frequency tool using JavaScript script',
    'Build a Slack alert webhook tool that sends rich JSON notifications',
  ];

  const handleGenerate = async (p?: string) => {
    const activePrompt = p || prompt;
    if (!activePrompt.trim()) return;

    setLoading(true);
    setError(null);
    setGeneratedResult(null);
    setRegisteredSuccess(false);

    try {
      const res = await fetch('/api/v1/mcp/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: activePrompt }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to generate MCP tool');
      }

      const data = await res.json();
      setGeneratedResult(data);
      if (data.sampleArgs) {
        setTestArgs(JSON.stringify(data.sampleArgs, null, 2));
      }
    } catch (err: any) {
      setError(err.message || 'Error communicating with AI Tool Studio');
    } finally {
      setLoading(false);
    }
  };

  const handleTestRun = async () => {
    if (!generatedResult) return;
    setTestLoading(true);
    setTestResult(null);

    try {
      let parsedArgs = {};
      try {
        parsedArgs = JSON.parse(testArgs);
      } catch (e) {
        throw new Error('Invalid JSON in test arguments');
      }

      if (generatedResult.type === 'custom_script') {
        const scriptFunc = new Function('args', 'fetch', `
          return (async () => {
            ${generatedResult.customScript}
          })();
        `);
        const result = await scriptFunc(parsedArgs, window.fetch.bind(window));
        setTestResult({ success: true, result });
      } else if (generatedResult.type === 'webhook') {
        const { url, method, headers, bodyTemplate } = generatedResult.webhookConfig || {};
        let finalUrl = url;
        for (const [k, v] of Object.entries(parsedArgs)) {
          finalUrl = finalUrl.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
        }
        let body = undefined;
        if (bodyTemplate && method !== 'GET') {
          let bStr = bodyTemplate;
          for (const [k, v] of Object.entries(parsedArgs)) {
            bStr = bStr.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
          }
          body = bStr;
        }

        const res = await fetch(finalUrl, {
          method: method || 'GET',
          headers: headers || { 'Content-Type': 'application/json' },
          body,
        });
        const contentType = res.headers.get('content-type') || '';
        let data;
        if (contentType.includes('application/json')) {
          data = await res.json();
        } else {
          data = await res.text();
        }
        setTestResult({ success: true, status: res.status, result: data });
      }
    } catch (err: any) {
      setTestResult({ success: false, error: err.message });
    } finally {
      setTestLoading(false);
    }
  };

  const handleRegisterToHub = async () => {
    if (!generatedResult) return;
    try {
      const serverDef: Omit<MCPServerDefinition, 'id' | 'createdAt'> = {
        name: generatedResult.serverName,
        description: generatedResult.description,
        type: generatedResult.type,
        category: generatedResult.category || 'custom',
        enabled: true,
        icon: 'Sparkles',
        customScript: generatedResult.customScript,
        webhookConfig: generatedResult.webhookConfig,
        tools: [
          {
            name: generatedResult.toolName,
            description: generatedResult.toolDescription,
            category: generatedResult.category || 'custom',
            inputSchema: generatedResult.inputSchema,
          },
        ],
      };

      await onRegisterServer(serverDef);
      setRegisteredSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to register server to MCP Hub');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-12 -translate-y-12">
          <Sparkles className="w-96 h-96 text-white" />
        </div>
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/20 text-amber-300 border border-amber-400/30 mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Gemini AI Tool Generator</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Prompt-to-MCP Tool Studio</h2>
          <p className="mt-2 text-indigo-200 text-sm leading-relaxed">
            Describe any tool, cURL command, or REST API endpoint in natural language. Gemini AI will instantly author a complete Model Context Protocol (MCP) server definition, custom JavaScript logic, and JSON Schema for your AI agents.
          </p>
        </div>
      </div>

      {/* Input Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <label className="block text-sm font-semibold text-slate-800">
          What tool do you want to create for your connected AI agents?
        </label>
        <div className="relative">
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Create a weather lookup MCP tool that takes a city name and returns temperature, humidity, and forecast using OpenWeather API..."
            className="w-full rounded-xl border border-slate-300 p-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
          />
          <button
            onClick={() => handleGenerate()}
            disabled={loading || !prompt.trim()}
            className="absolute right-3 bottom-3 inline-flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-500 disabled:opacity-50 transition-all shadow-md shadow-indigo-600/30"
          >
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Authoring Code...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Generate MCP Tool</span>
              </>
            )}
          </button>
        </div>

        {/* Sample Prompts */}
        <div className="pt-2">
          <span className="text-xs font-medium text-slate-500">Quick Start Examples:</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {samplePrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setPrompt(p);
                  handleGenerate(p);
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors border border-slate-200"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start space-x-2">
            <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Generated Result Output */}
      {generatedResult && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 font-mono">
                  {generatedResult.type}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 font-mono">
                  {generatedResult.category}
                </span>
                <h3 className="text-lg font-bold text-slate-900">{generatedResult.serverName}</h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">{generatedResult.description}</p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleRegisterToHub}
                disabled={registeredSuccess}
                className={`inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-md ${
                  registeredSuccess
                    ? 'bg-emerald-600 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30'
                }`}
              >
                {registeredSuccess ? (
                  <>
                    <CheckCircle className="h-4 w-4" />
                    <span>Registered to MCP Hub!</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    <span>Register to MCP Hub</span>
                  </>
                )}
              </button>
              {registeredSuccess && (
                <button
                  onClick={onNavigateToHub}
                  className="inline-flex items-center space-x-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 underline"
                >
                  <span>View in Hub</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tool Specs & Schema */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
                <Code className="h-4 w-4 text-indigo-600" />
                <span>Tool Specification & Input Schema</span>
              </h4>

              <div className="bg-slate-900 rounded-xl p-4 text-slate-100 font-mono text-xs overflow-x-auto space-y-2">
                <div>
                  <span className="text-indigo-400">Tool Name:</span> <span className="text-amber-300">{generatedResult.toolName}</span>
                </div>
                <div>
                  <span className="text-indigo-400">Description:</span> <span className="text-slate-300">{generatedResult.toolDescription}</span>
                </div>
                <div className="pt-2 border-t border-slate-800">
                  <span className="text-indigo-400">JSON Schema:</span>
                  <pre className="text-emerald-300 mt-1 whitespace-pre-wrap">
                    {JSON.stringify(generatedResult.inputSchema, null, 2)}
                  </pre>
                </div>
              </div>

              {/* Code Preview */}
              <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5 pt-2">
                <Zap className="h-4 w-4 text-indigo-600" />
                <span>Generated Execution Logic</span>
              </h4>
              <div className="bg-slate-900 rounded-xl p-4 text-slate-100 font-mono text-xs overflow-x-auto max-h-60">
                {generatedResult.customScript ? (
                  <pre className="text-indigo-300 whitespace-pre-wrap">{generatedResult.customScript}</pre>
                ) : (
                  <pre className="text-emerald-300 whitespace-pre-wrap">{JSON.stringify(generatedResult.webhookConfig, null, 2)}</pre>
                )}
              </div>
            </div>

            {/* Test Execution Panel */}
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 space-y-4">
              <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
                <Play className="h-4 w-4 text-emerald-600" />
                <span>Live Test Sandbox</span>
              </h4>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Test Arguments (JSON):</label>
                <textarea
                  rows={4}
                  value={testArgs}
                  onChange={(e) => setTestArgs(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                onClick={handleTestRun}
                disabled={testLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center space-x-2"
              >
                {testLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Running Test...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>Run Test Execution</span>
                  </>
                )}
              </button>

              {testResult && (
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-700">Execution Output:</span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${testResult.success ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                      {testResult.success ? 'SUCCESS' : 'FAILED'}
                    </span>
                  </div>
                  <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto max-h-48">
                    {JSON.stringify(testResult, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
