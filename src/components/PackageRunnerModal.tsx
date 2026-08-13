import React, { useState } from 'react';
import {
  Layers,
  XCircle,
  Terminal,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Zap,
  Sparkles,
  Download,
  Plus,
  Trash2,
  Box,
} from 'lucide-react';

interface PackageRunnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInstalled: () => void;
}

export const PackageRunnerModal: React.FC<PackageRunnerModalProps> = ({
  isOpen,
  onClose,
  onInstalled,
}) => {
  const [packageManager, setPackageManager] = useState<'bunx' | 'bun' | 'npx' | 'uvx' | 'python' | 'npm'>('bunx');
  const [packageName, setPackageName] = useState<string>('@modelcontextprotocol/server-filesystem');
  const [serverName, setServerName] = useState<string>('Filesystem Explorer MCP');
  const [category, setCategory] = useState<'dev' | 'data' | 'code' | 'web' | 'media'>('dev');
  const [argsList, setArgsList] = useState<string>('/workspace');
  const [envVars, setEnvVars] = useState<Array<{ id: string; key: string; value: string }>>([]);
  const [isInstalling, setIsInstalling] = useState<boolean>(false);
  const [installResult, setInstallResult] = useState<{ success?: boolean; message?: string } | null>(null);

  if (!isOpen) return null;

  const popularPackages = [
    {
      name: '@modelcontextprotocol/server-filesystem',
      pm: 'bunx' as const,
      category: 'dev' as const,
      args: '/workspace',
      title: 'Filesystem Explorer MCP',
      desc: 'Access workspace files, directories, and project source code.',
    },
    {
      name: 'mcp-server-git',
      pm: 'uvx' as const,
      category: 'code' as const,
      args: '--repository .',
      title: 'Git Repository & History MCP',
      desc: 'Inspect git commits, branches, staged diffs, and history logs.',
    },
    {
      name: 'mcp-server-sqlite',
      pm: 'uvx' as const,
      category: 'data' as const,
      args: '--db-path /workspace/data.db',
      title: 'SQLite Database MCP',
      desc: 'Execute queries, table schemas, and relational SQLite operations.',
    },
    {
      name: '@modelcontextprotocol/server-memory',
      pm: 'npx' as const,
      category: 'data' as const,
      args: '',
      title: 'Knowledge Graph Memory MCP',
      desc: 'Entity and relation-based persistent knowledge graph memory.',
    },
    {
      name: 'mcp-server-fetch',
      pm: 'uvx' as const,
      category: 'web' as const,
      args: '',
      title: 'Web Fetch & HTML to Markdown MCP',
      desc: 'Scrapes web pages and converts dynamic HTML to Markdown.',
    },
    {
      name: 'mcp-server-brave-search',
      pm: 'npx' as const,
      category: 'web' as const,
      args: '',
      title: 'Brave Search Engine MCP',
      desc: 'Real-time live web indexing and search result extraction.',
    },
  ];

  const handleSelectPopular = (pkg: typeof popularPackages[0]) => {
    setPackageManager(pkg.pm);
    setPackageName(pkg.name);
    setServerName(pkg.title);
    setCategory(pkg.category);
    setArgsList(pkg.args);
  };

  const handleAddEnv = () => {
    setEnvVars((prev) => [...prev, { id: `env-${Date.now()}`, key: '', value: '' }]);
  };

  const handleRemoveEnv = (id: string) => {
    setEnvVars((prev) => prev.filter((e) => e.id !== id));
  };

  const handleUpdateEnv = (id: string, field: 'key' | 'value', val: string) => {
    setEnvVars((prev) =>
      prev.map((e) => (e.id === id ? { ...e, [field]: val } : e))
    );
  };

  const handleInstall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packageName.trim()) return;

    setIsInstalling(true);
    setInstallResult(null);

    try {
      const customEnvMap: Record<string, string> = {};
      envVars.forEach((e) => {
        if (e.key.trim()) customEnvMap[e.key.trim()] = e.value;
      });

      const parsedArgs = argsList.trim() ? argsList.split(/\s+/).filter(Boolean) : [];

      const res = await fetch('/api/v1/mcp/install-package', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageManager,
          packageName: packageName.trim(),
          serverName: serverName.trim() || `MCP (${packageManager} ${packageName})`,
          category,
          args: parsedArgs,
          customEnv: customEnvMap,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setInstallResult({
          success: true,
          message: data.message || `Successfully installed ${packageName}!`,
        });
        setTimeout(() => {
          onInstalled();
          onClose();
        }, 1200);
      } else {
        setInstallResult({
          success: false,
          message: data.error || 'Failed to install MCP package.',
        });
      }
    } catch (err: any) {
      setInstallResult({
        success: false,
        message: err.message || 'Error executing package installer.',
      });
    } finally {
      setIsInstalling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 my-8">
        <div className="flex items-start justify-between border-b border-slate-100 pb-5">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
              <Download className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-800 border border-indigo-200">
                  BROWSER RUNNER & INSTALLER
                </span>
                <span className="text-xs text-slate-500 font-medium">bun / bunx / npx / uvx / python / npm</span>
              </div>
              <h3 className="text-xl font-black text-slate-900 mt-0.5">
                Install Any MCP Server from Browser
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition"
          >
            <XCircle className="w-6 h-6" />
          </button>
        </div>

        {/* 1-Click Community Preset Carousel */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            1-Click Popular MCP Packages
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {popularPackages.map((pkg) => (
              <button
                key={pkg.name}
                type="button"
                onClick={() => handleSelectPopular(pkg)}
                className={`p-2.5 rounded-xl border text-left transition ${
                  packageName === pkg.name
                    ? 'border-indigo-600 bg-indigo-50/80 text-indigo-900 shadow-xs'
                    : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold text-indigo-600 mb-1">
                  <span>{pkg.pm}</span>
                  <span className="text-slate-400 font-mono">{pkg.category}</span>
                </div>
                <div className="text-xs font-bold truncate text-slate-900">{pkg.title}</div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">{pkg.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleInstall} className="space-y-4 text-xs sm:text-sm">
          {/* Package Manager & Package Name */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">Package Runner</label>
              <select
                value={packageManager}
                onChange={(e) => setPackageManager(e.target.value as any)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500"
              >
                <option value="bunx">⚡ bunx (Fastest)</option>
                <option value="bun">🥟 bun</option>
                <option value="npx">📦 npx (Node.js)</option>
                <option value="uvx">🐍 uvx (Python UV)</option>
                <option value="python">🐍 python / pip</option>
                <option value="npm">📦 npm</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-800 mb-1">
                Package Name or Command
              </label>
              <input
                type="text"
                required
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                placeholder="e.g. @modelcontextprotocol/server-filesystem"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Server Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">MCP Server Display Name</label>
              <input
                type="text"
                required
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                placeholder="e.g. Filesystem Explorer MCP"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">Tool Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500"
              >
                <option value="dev">Developer & System Tools</option>
                <option value="code">Code & Syntax Tools</option>
                <option value="data">Data & Databases</option>
                <option value="web">Web & Scrapers</option>
                <option value="media">Media & Visuals</option>
              </select>
            </div>
          </div>

          {/* Command Line Arguments */}
          <div>
            <label className="block font-bold text-slate-800 mb-1">
              CLI Arguments & Flags (Space-separated)
            </label>
            <input
              type="text"
              value={argsList}
              onChange={(e) => setArgsList(e.target.value)}
              placeholder="e.g. /workspace --readonly or --db-path /data.db"
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Environment Variables */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 text-xs">Custom Environment Variables (Optional)</span>
              <button
                type="button"
                onClick={handleAddEnv}
                className="px-2 py-1 text-[11px] font-semibold bg-white hover:bg-slate-100 text-indigo-600 border border-slate-300 rounded-lg flex items-center space-x-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add Variable</span>
              </button>
            </div>

            {envVars.map((env) => (
              <div key={env.id} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={env.key}
                  onChange={(e) => handleUpdateEnv(env.id, 'key', e.target.value)}
                  placeholder="ENV_NAME"
                  className="w-1/2 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs uppercase"
                />
                <input
                  type="text"
                  value={env.value}
                  onChange={(e) => handleUpdateEnv(env.id, 'value', e.target.value)}
                  placeholder="value"
                  className="w-1/2 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveEnv(env.id)}
                  className="p-1.5 text-slate-400 hover:text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {installResult && (
            <div
              className={`p-3 rounded-xl flex items-center space-x-2 text-xs ${
                installResult.success
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {installResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-red-600" />}
              <span>{installResult.message}</span>
            </div>
          )}

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isInstalling}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition flex items-center space-x-2"
            >
              {isInstalling ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              <span>{isInstalling ? 'Installing MCP Package...' : 'Install & Enable in Hub'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
