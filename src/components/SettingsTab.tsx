import React from 'react';
import { Settings, ShieldCheck, Key, FileCode, Copy, Check, Download, ExternalLink, Server } from 'lucide-react';
import { ServerStats } from '../types';

interface SettingsTabProps {
  stats: ServerStats | null;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({ stats }) => {
  const [openApiSpec, setOpenApiSpec] = React.useState<any>(null);
  const [copiedSpec, setCopiedSpec] = React.useState<boolean>(false);
  const [loadingSpec, setLoadingSpec] = React.useState<boolean>(false);

  const fetchOpenApi = async () => {
    setLoadingSpec(true);
    try {
      const res = await fetch('/openapi.json');
      const data = await res.json();
      setOpenApiSpec(data);
    } catch (err) {
      console.error('Failed to fetch OpenAPI spec:', err);
    } finally {
      setLoadingSpec(false);
    }
  };

  React.useEffect(() => {
    fetchOpenApi();
  }, []);

  const downloadOpenApiJSON = () => {
    if (!openApiSpec) return;
    const jsonStr = JSON.stringify(openApiSpec, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'do_everything_api_openapi_v3.json';
    a.click();
  };

  const copySpec = () => {
    if (!openApiSpec) return;
    navigator.clipboard.writeText(JSON.stringify(openApiSpec, null, 2));
    setCopiedSpec(true);
    setTimeout(() => setCopiedSpec(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
        <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
          <Settings className="h-6 w-6 text-indigo-600" />
          <span>Self-Hosting Configuration & OpenAPI Specification</span>
        </h2>
        <p className="text-xs text-slate-600">
          Manage system runtime configuration, security environment variables, and export OpenAPI 3.0 schemas.
        </p>
      </div>

      {/* Grid: Environment Check & Server Params */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Environment Credentials */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <Key className="h-5 w-5 text-amber-500" />
            <span>AI Model & API Secrets Status</span>
          </h3>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">GEMINI_API_KEY</span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  stats?.hasGeminiKey ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {stats?.hasGeminiKey ? 'ACTIVE & CONFIGURED' : 'USING HEURISTIC FALLBACK'}
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Required for web search synthesis, AI document summarization, and LLM classification. AI Studio injects this automatically from the Secrets panel.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">NETWORK_PORT & BINDING</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                0.0.0.0 : 3000
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Bound to all network interfaces for local network self-hosting and container reverse proxy ingress.
            </p>
          </div>
        </div>

        {/* Security & Access */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <span>Security & CORS Headers</span>
          </h3>

          <div className="space-y-3 text-xs text-slate-600">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="font-semibold text-slate-800">Access-Control-Allow-Origin</span>
              <code className="bg-slate-100 px-2 py-0.5 rounded text-indigo-600 font-mono">* (All Origins)</code>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="font-semibold text-slate-800">Allowed HTTP Methods</span>
              <code className="bg-slate-100 px-2 py-0.5 rounded text-indigo-600 font-mono">GET, POST, PUT, DELETE</code>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="font-semibold text-slate-800">MCP Protocol Header</span>
              <code className="bg-slate-100 px-2 py-0.5 rounded text-indigo-600 font-mono">X-MCP-Version: 2024-11-05</code>
            </div>

            <div className="flex items-center justify-between py-2">
              <span className="font-semibold text-slate-800">SSE Stream Timeout</span>
              <code className="bg-slate-100 px-2 py-0.5 rounded text-indigo-600 font-mono">15s Keep-Alive Ping</code>
            </div>
          </div>
        </div>
      </div>

      {/* OpenAPI Specification Section */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <FileCode className="h-5 w-5 text-indigo-600" />
              <span>OpenAPI 3.0 Specification</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Auto-generated OpenAPI schema for Swagger UI, Postman, or importing into external LLM agents.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={copySpec}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs transition-colors flex items-center space-x-1.5 border border-slate-200"
            >
              {copiedSpec ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedSpec ? 'Copied JSON' : 'Copy Spec'}</span>
            </button>

            <button
              onClick={downloadOpenApiJSON}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition-all flex items-center space-x-1.5 shadow-sm shadow-indigo-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export openapi.json</span>
            </button>
          </div>
        </div>

        {/* Spec Json Preview */}
        <div className="p-4 bg-slate-900 text-indigo-300 rounded-xl text-xs font-mono overflow-x-auto max-h-80 border border-slate-800">
          {loadingSpec ? (
            <span className="text-slate-500">Loading OpenAPI schema...</span>
          ) : (
            <pre>{JSON.stringify(openApiSpec, null, 2)}</pre>
          )}
        </div>
      </div>
    </div>
  );
};
