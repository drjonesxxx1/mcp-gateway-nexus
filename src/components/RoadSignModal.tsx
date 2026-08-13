import React, { useState } from 'react';
import {
  Compass,
  XCircle,
  Key,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Globe,
  Shield,
  Eye,
  EyeOff,
  Radio,
  Sparkles,
} from 'lucide-react';
import { MCPServerDefinition } from '../types';

interface RoadSignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveRoadSign: (server: Partial<MCPServerDefinition>) => Promise<void>;
  existingServer?: MCPServerDefinition | null;
}

export const RoadSignModal: React.FC<RoadSignModalProps> = ({
  isOpen,
  onClose,
  onSaveRoadSign,
  existingServer,
}) => {
  const [signpostTitle, setSignpostTitle] = useState<string>(
    existingServer?.roadSign?.signpostTitle || 'LOOK HERE: Windows Workstation Desktop MCP'
  );
  const [serverName, setServerName] = useState<string>(
    existingServer?.name || 'Windows Desktop Automation MCP'
  );
  const [targetHostLocation, setTargetHostLocation] = useState<string>(
    existingServer?.roadSign?.targetHostLocation || existingServer?.endpointUrl || 'http://192.168.1.150:8000/mcp'
  );
  const [osPlatform, setOsPlatform] = useState<'windows' | 'macos' | 'linux' | 'cloud' | 'docker'>(
    existingServer?.roadSign?.osPlatform || 'windows'
  );
  const [directionsInstructions, setDirectionsInstructions] = useState<string>(
    existingServer?.roadSign?.directionsInstructions ||
      'Directs AI models and sub-agents to access local Windows workstation tools (PowerShell CLI, registry access, desktop automation) with injected Bearer token credentials.'
  );

  // Key-value credentials map
  const [credentialsList, setCredentialsList] = useState<Array<{ id: string; key: string; value: string; isSecret: boolean }>>(() => {
    const existingKeys = existingServer?.roadSign?.credentialKeys || existingServer?.headers || {};
    const entries = Object.entries(existingKeys);
    if (entries.length > 0) {
      return entries.map(([key, value], idx) => ({
        id: `cred-${idx}`,
        key,
        value: String(value),
        isSecret: true,
      }));
    }
    return [
      { id: 'cred-1', key: 'Authorization', value: 'Bearer win_mcp_sec_9941a8', isSecret: true },
      { id: 'cred-2', key: 'X-Client-Origin', value: 'DoEverythingMCP-Nexus', isSecret: false },
    ];
  });

  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [testStatus, setTestStatus] = useState<{ success?: boolean; message?: string; latency?: number } | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleAddCredential = () => {
    setCredentialsList((prev) => [
      ...prev,
      { id: `cred-${Date.now()}`, key: '', value: '', isSecret: true },
    ]);
  };

  const handleRemoveCredential = (id: string) => {
    setCredentialsList((prev) => prev.filter((c) => c.id !== id));
  };

  const handleUpdateCredential = (id: string, field: 'key' | 'value', val: string) => {
    setCredentialsList((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: val } : c))
    );
  };

  const toggleReveal = (id: string) => {
    setRevealedSecrets((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestStatus(null);
    const startTime = Date.now();

    try {
      const headersMap: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      credentialsList.forEach((c) => {
        if (c.key.trim()) headersMap[c.key.trim()] = c.value;
      });

      const res = await fetch(targetHostLocation, {
        method: 'POST',
        headers: headersMap,
        body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method: 'ping' }),
      });

      const latency = Date.now() - startTime;
      if (res.ok) {
        setTestStatus({
          success: true,
          latency,
          message: `Remote Signpost responded 200 OK (${latency}ms). Credentials valid!`,
        });
      } else {
        setTestStatus({
          success: false,
          latency,
          message: `Remote server responded with HTTP ${res.status}: ${res.statusText}`,
        });
      }
    } catch (err: any) {
      setTestStatus({
        success: false,
        latency: Date.now() - startTime,
        message: `Connection check failed: ${err.message || 'Network unreachable'}. Please verify host address and firewall rules.`,
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetHostLocation.trim()) {
      alert('Target Host Location URL is required.');
      return;
    }

    setIsSaving(true);
    try {
      const credentialKeysMap: Record<string, string> = {};
      credentialsList.forEach((c) => {
        if (c.key.trim()) {
          credentialKeysMap[c.key.trim()] = c.value;
        }
      });

      const roadSignPayload: Partial<MCPServerDefinition> = {
        id: existingServer?.id,
        name: serverName,
        description: directionsInstructions,
        type: 'remote_http',
        category: 'dev',
        enabled: true,
        endpointUrl: targetHostLocation,
        headers: credentialKeysMap,
        roadSign: {
          isRoadSign: true,
          signpostTitle: signpostTitle.trim(),
          targetHostLocation: targetHostLocation.trim(),
          directionsInstructions: directionsInstructions.trim(),
          credentialKeys: credentialKeysMap,
          osPlatform,
        },
        tools: existingServer?.tools && existingServer.tools.length > 0 ? existingServer.tools : [
          {
            name: `${osPlatform}_remote_command_exec`,
            description: `Execute commands on remote ${osPlatform} machine (${signpostTitle})`,
            category: 'dev',
            inputSchema: {
              type: 'object',
              properties: {
                command: { type: 'string', description: 'Command to execute on the remote machine' },
              },
              required: ['command'],
            },
          },
        ],
        healthStatus: 'healthy',
        lastPingAt: new Date().toISOString(),
      };

      await onSaveRoadSign(roadSignPayload);
      onClose();
    } catch (err: any) {
      alert('Failed to save Road Sign: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 my-8">
        {/* Header with Highway Sign Metaphor */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-5">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 font-black flex items-center justify-center shadow-md border-2 border-amber-400">
              <Compass className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
                  ROAD SIGN SIGNPOST
                </span>
                <span className="text-xs text-slate-500 font-medium">Remote Host Bridge</span>
              </div>
              <h3 className="text-xl font-black text-slate-900 mt-0.5">
                {existingServer ? 'Edit Remote MCP Road Sign' : 'Erect New MCP Road Sign & Signpost'}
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

        {/* Visual Road Sign Metaphor Preview */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 rounded-2xl p-4 text-slate-950 shadow-inner border-2 border-amber-600">
          <div className="flex items-center justify-between text-xs font-black tracking-widest uppercase mb-1 opacity-80">
            <span>HIGHWAY SIGNPOST • MCP NEXUS ROUTE</span>
            <span>OS: {osPlatform.toUpperCase()}</span>
          </div>
          <div className="text-base sm:text-lg font-black tracking-tight text-slate-950 flex items-center space-x-2">
            <span>👉</span>
            <span>{signpostTitle || 'LOOK HERE: Remote Host MCP'}</span>
          </div>
          <div className="text-xs text-slate-900 font-mono mt-1 bg-amber-200/80 px-2 py-1 rounded inline-block">
            Target Host: {targetHostLocation || 'http://[remote-ip]:8000/mcp'}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-xs sm:text-sm">
          {/* Signpost Title & Host OS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-800 mb-1">
                Road Sign Title (e.g., "LOOK HERE: Windows Workstation MCP")
              </label>
              <input
                type="text"
                required
                value={signpostTitle}
                onChange={(e) => setSignpostTitle(e.target.value)}
                placeholder="LOOK HERE: Windows Workstation Desktop MCP"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">Remote OS Platform</label>
              <select
                value={osPlatform}
                onChange={(e) => setOsPlatform(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold"
              >
                <option value="windows">🪟 Windows</option>
                <option value="macos">🍎 macOS</option>
                <option value="linux">🐧 Linux</option>
                <option value="cloud">☁️ Cloud Node</option>
                <option value="docker">🐳 Docker Host</option>
              </select>
            </div>
          </div>

          {/* Remote Host URL & Server Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">MCP Server Registered Name</label>
              <input
                type="text"
                required
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                placeholder="e.g. Windows Desktop Automation MCP"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Remote Host Endpoint URL
              </label>
              <input
                type="url"
                required
                value={targetHostLocation}
                onChange={(e) => setTargetHostLocation(e.target.value)}
                placeholder="http://192.168.1.150:8000/mcp or https://mcp.domain.com/mcp"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Road Sign Instructions / Guidance */}
          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Directions & Access Instructions for Agents
            </label>
            <textarea
              rows={2}
              value={directionsInstructions}
              onChange={(e) => setDirectionsInstructions(e.target.value)}
              placeholder="Tell agents how to utilize this remote signpost and what tools it exposes..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 text-xs"
            />
          </div>

          {/* Interactive Credential & API Key Manager */}
          <div className="bg-slate-900 text-white p-4 sm:p-5 rounded-2xl space-y-4 border border-slate-800 shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Key className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-sm text-slate-100">Remote API Keys & Header Credentials</span>
              </div>
              <button
                type="button"
                onClick={handleAddCredential}
                className="px-2.5 py-1 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40 rounded-lg text-xs font-semibold flex items-center space-x-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Header / Key</span>
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Credentials configured here will be automatically injected into HTTP headers whenever an AI agent routes a tool call to this signpost.
            </p>

            <div className="space-y-2.5">
              {credentialsList.map((cred) => {
                const isRevealed = revealedSecrets[cred.id];
                return (
                  <div key={cred.id} className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={cred.key}
                      onChange={(e) => handleUpdateCredential(cred.id, 'key', e.target.value)}
                      placeholder="Header Name (e.g. Authorization or X-API-Key)"
                      className="w-1/3 px-3 py-2 bg-slate-800 text-amber-300 rounded-xl border border-slate-700 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-400"
                    />
                    <div className="relative flex-1">
                      <input
                        type={isRevealed ? 'text' : 'password'}
                        value={cred.value}
                        onChange={(e) => handleUpdateCredential(cred.id, 'value', e.target.value)}
                        placeholder="Token / Secret Value (e.g. Bearer win_mcp_sec_9941a8)"
                        className="w-full px-3 py-2 pr-9 bg-slate-800 text-slate-200 rounded-xl border border-slate-700 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => toggleReveal(cred.id)}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-200"
                      >
                        {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    {credentialsList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCredential(cred.id)}
                        className="p-2 text-slate-400 hover:text-red-400 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Test Connection Button */}
            <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold rounded-xl text-xs flex items-center space-x-2 border border-slate-700 transition"
              >
                {isTesting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Radio className="w-3.5 h-3.5" />}
                <span>{isTesting ? 'Pinging Remote Host...' : 'Ping Remote Road Sign'}</span>
              </button>

              {testStatus && (
                <div
                  className={`text-xs px-3 py-1.5 rounded-lg flex items-center space-x-1.5 ${
                    testStatus.success
                      ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-700/50'
                      : 'bg-red-900/50 text-red-300 border border-red-700/50'
                  }`}
                >
                  {testStatus.success ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                  <span>{testStatus.message}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl shadow-md transition flex items-center space-x-2"
            >
              {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Compass className="w-4 h-4" />}
              <span>{isSaving ? 'Saving Signpost...' : 'Save & Publish Road Sign'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
