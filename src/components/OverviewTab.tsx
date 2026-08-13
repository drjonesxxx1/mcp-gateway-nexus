import React from 'react';
import { Server, Cpu, Activity, Database, Wrench, ArrowRight, Copy, Check, Zap, Globe, Code, ShieldCheck } from 'lucide-react';
import { ServerStats } from '../types';

interface OverviewTabProps {
  stats: ServerStats | null;
  setActiveTab: (tab: string) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ stats, setActiveTab }) => {
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const baseUrl = window.location.origin;

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const formatUptime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const hrs = Math.floor(mins / 60);
    if (hrs > 0) return `${hrs}h ${mins % 60}m`;
    if (mins > 0) return `${mins}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
            <Zap className="h-3.5 w-3.5 text-indigo-400" />
            <span>Ready for Local & Network Agent Integration</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Self-Hosted "Do Everything" Tool Suite & MCP Engine
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Connect Claude Desktop, Cursor, Custom Agents, or LangChain to this server via standard Model Context Protocol (MCP) or REST endpoints. Gives your agent instant access to web scraping, code sandboxing, data conversions, chart generation, memory vault, and network diagnostics.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTab('mcp-hub')}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-md shadow-indigo-600/30"
            >
              <Cpu className="h-4 w-4" />
              <span>MCP Server Hub & Store</span>
              <ArrowRight className="h-4 w-4 ml-1" />
            </button>
            <button
              onClick={() => setActiveTab('mcp-guide')}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm transition-all border border-white/10"
            >
              <Cpu className="h-4 w-4" />
              <span>Connect MCP Agent</span>
            </button>
            <button
              onClick={() => setActiveTab('playground')}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm transition-all border border-white/10"
            >
              <Wrench className="h-4 w-4" />
              <span>Test Tools Suite</span>
            </button>
          </div>
        </div>
      </div>

      {/* Real-time Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Server Status</span>
            <Server className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-xl sm:text-2xl font-bold text-slate-900">Online</span>
            <span className="text-xs text-slate-500 font-mono">({formatUptime(stats?.uptimeSeconds || 0)})</span>
          </div>
          <p className="text-xs text-slate-500">Binds to 0.0.0.0:3000</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">MCP Requests</span>
            <Cpu className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-xl sm:text-2xl font-bold text-slate-900">{stats?.mcpRequests || 0}</span>
            <span className="text-xs text-slate-500 font-mono">RPC Calls</span>
          </div>
          <p className="text-xs text-slate-500">JSON-RPC 2.0 & SSE Stream</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Tool Catalog</span>
            <Wrench className="h-4 w-4 text-sky-500" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-xl sm:text-2xl font-bold text-slate-900">{stats?.registeredToolsCount || 19}</span>
            <span className="text-xs text-slate-500 font-mono">Active Tools</span>
          </div>
          <p className="text-xs text-slate-500">Web, Code, Data, Media, Memory</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Memory Vault</span>
            <Database className="h-4 w-4 text-amber-500" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-xl sm:text-2xl font-bold text-slate-900">{stats?.activeMemoryItems || 0}</span>
            <span className="text-xs text-slate-500 font-mono">Records</span>
          </div>
          <p className="text-xs text-slate-500">Agent Persistent KV Storage</p>
        </div>
      </div>

      {/* Endpoints & Configuration Summary */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
          <Globe className="h-5 w-5 text-indigo-600" />
          <span>Self-Hosted Server Connection Endpoints</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">MCP Protocol Endpoint</span>
              <button
                onClick={() => copyToClipboard(`${baseUrl}/mcp`, 'mcp')}
                className="text-xs text-indigo-600 hover:text-indigo-700 font-medium inline-flex items-center space-x-1"
              >
                {copiedKey === 'mcp' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === 'mcp' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <code className="block p-2.5 bg-slate-900 text-indigo-300 rounded-lg text-xs font-mono overflow-x-auto">
              {baseUrl}/mcp
            </code>
            <p className="text-xs text-slate-500">
              For Claude Desktop, Cursor, and MCP JSON-RPC clients.
            </p>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">REST API Base URL</span>
              <button
                onClick={() => copyToClipboard(`${baseUrl}/api/v1`, 'rest')}
                className="text-xs text-indigo-600 hover:text-indigo-700 font-medium inline-flex items-center space-x-1"
              >
                {copiedKey === 'rest' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === 'rest' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <code className="block p-2.5 bg-slate-900 text-indigo-300 rounded-lg text-xs font-mono overflow-x-auto">
              {baseUrl}/api/v1
            </code>
            <p className="text-xs text-slate-500">
              For direct REST tool calls and custom integrations.
            </p>
          </div>
        </div>
      </div>

      {/* Architecture & Capability Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
            <Code className="h-5 w-5" />
          </div>
          <h4 className="text-base font-bold text-slate-900">Web & Code Sandbox</h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            Fetch & convert HTML to clean markdown, run web searches, execute sandboxed JavaScript code expressions, evaluate statistical formulas, test regular expressions.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <Database className="h-5 w-5" />
          </div>
          <h4 className="text-base font-bold text-slate-900">Data & Media Engines</h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            Convert between JSON, CSV, YAML, XML & Query Strings. Generate cryptographic hashes (SHA256, HMAC, UUID), SVG charts, QR codes, and text diffs.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="h-10 w-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h4 className="text-base font-bold text-slate-900">Agent Long-Term Memory</h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            Allow agents to store and search long-term memory records with tags, metadata, and optional TTL expiration for persistent context retention.
          </p>
        </div>
      </div>
    </div>
  );
};
