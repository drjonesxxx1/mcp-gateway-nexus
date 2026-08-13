import React from 'react';
import { Server, Cpu, Wrench, Database, Activity, Settings, Copy, Check, Terminal, Layers, Sparkles, GitBranch, ShieldCheck, BarChart3 } from 'lucide-react';
import { ServerStats } from '../types';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  stats: ServerStats | null;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, stats }) => {
  const [copied, setCopied] = React.useState(false);
  const serverUrl = window.location.origin;

  const copyServerUrl = () => {
    navigator.clipboard.writeText(serverUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Server },
    { id: 'mcp-hub', label: 'MCP Hub Store', icon: Layers, badge: stats?.activeMCPServersCount },
    { id: 'mcp-studio', label: 'AI Tool Studio', icon: Sparkles },
    { id: 'workflows', label: 'Workflows & Pipelines', icon: GitBranch },
    { id: 'security', label: 'Agent Security & Keys', icon: ShieldCheck },
    { id: 'analytics', label: 'Analytics & Traffic', icon: BarChart3 },
    { id: 'mcp-guide', label: 'MCP Connect', icon: Cpu },
    { id: 'playground', label: 'Tool Suite', icon: Wrench },
    { id: 'memory', label: 'Memory Vault', icon: Database },
    { id: 'logs', label: 'Activity Logs', icon: Activity },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <header className="border-b border-slate-200 bg-white/95 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-sky-500 flex items-center justify-center text-white shadow-md shadow-indigo-200">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">Do Everything MCP Hub</h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
                  MCP Hub Aggregator
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">Central Store & Proxy Registry for Model Context Protocol Servers</p>
            </div>
          </div>

          {/* Quick Copy & Status */}
          <div className="flex items-center space-x-3">
            <button
              onClick={copyServerUrl}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors border border-slate-200"
              title="Copy Server Endpoint URL"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />}
              <span className="font-mono text-slate-800 hidden md:inline">{serverUrl}</span>
              <span className="md:hidden">Copy URL</span>
            </button>

            {stats && (
              <div className="hidden lg:flex items-center space-x-2 text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 font-mono">
                <span>Servers: <strong className="text-indigo-600">{stats.activeMCPServersCount || 0}</strong></span>
                <span className="text-slate-300">|</span>
                <span>Tools: <strong className="text-emerald-600">{stats.registeredToolsCount}</strong></span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto py-2 scrollbar-none border-t border-slate-100">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`ml-1 px-1.5 py-0.2 text-[10px] rounded-full font-mono ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
