import React, { useState, useEffect } from 'react';
import { BarChart3, Activity, Clock, Zap, Server, CheckCircle, XCircle, RefreshCw, Layers, ArrowUpRight, TrendingUp, Gauge } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { ServerStats } from '../types';

interface AnalyticsTabProps {
  stats: ServerStats | null;
}

const CATEGORY_COLORS: Record<string, string> = {
  web: '#4f46e5',
  code: '#0ea5e9',
  data: '#10b981',
  media: '#f59e0b',
  memory: '#a855f7',
  network: '#ec4899',
  dev: '#6366f1',
  custom: '#94a3b8',
};

const PIE_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#a855f7', '#ec4899', '#6366f1', '#94a3b8'];

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ stats }) => {
  const [routerStats, setRouterStats] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const fetchRouterStats = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/mcp/router/stats');
      if (res.ok) {
        const data = await res.json();
        setRouterStats(data);
        setLastUpdated(new Date().toLocaleTimeString());
      }
    } catch (err) {
      console.error('Failed to fetch router stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRouterStats();
    const interval = setInterval(fetchRouterStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const totalCalls = routerStats?.totalRoutedCalls ?? 0;
  const totalSuccess = routerStats?.totalSuccess ?? 0;
  const totalErrors = routerStats?.totalErrors ?? 0;
  const successRate = totalCalls > 0 ? Math.round((totalSuccess / totalCalls) * 100) : 0;
  const errorRate = totalCalls > 0 ? Math.round((totalErrors / totalCalls) * 100) : 0;
  const avgLatency = routerStats?.avgLatencyMs ?? stats?.avgLatencyMs ?? 0;

  const toolMetrics = routerStats?.toolMetrics || [];
  const topTools = toolMetrics.slice(0, 8).map((t: any) => ({ name: t.toolName, calls: t.totalCalls }));
  const categoryData = (routerStats?.categoryBreakdown || []).map((c: any) => ({ name: c.category, value: c.totalCalls }));
  const serverData = (routerStats?.serverBreakdown || []).slice(0, 10);
  const recentExecutions = routerStats?.recentExecutions || [];
  const trafficData = (routerStats?.trafficByHour || []).map((b: any) => ({
    hour: b.hour.slice(11, 16),
    calls: b.count,
    success: b.success,
    errors: b.errors,
    latency: b.avgLatencyMs,
  }));

  const fmtHour = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const EmptyState = ({ message }: { message: string }) => (
    <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-10">
      <Activity className="h-8 w-8 mb-2 opacity-40" />
      <p className="text-xs font-medium">{message}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-slate-800 relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="relative z-10 max-w-3xl space-y-2">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Live MCP Router & Telemetry Engine</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Router Performance & Tool Audit</h2>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Real invocation traffic, latency, and success rates across {stats?.totalMCPServersCount ?? 0} registered MCP servers. {lastUpdated && <span className="text-indigo-300 font-mono">Last sync {lastUpdated}</span>}
          </p>
        </div>
        <button
          onClick={fetchRouterStats}
          disabled={loading}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition flex items-center space-x-2 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400"><span className="text-[11px] font-bold uppercase tracking-wider">Total Calls</span><Activity className="h-4 w-4 text-indigo-600" /></div>
          <div className="text-2xl font-black text-slate-900 font-mono">{totalCalls}</div>
          <div className="text-[10px] text-slate-400">routed tool invocations</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400"><span className="text-[11px] font-bold uppercase tracking-wider">Success</span><CheckCircle className="h-4 w-4 text-emerald-600" /></div>
          <div className="text-2xl font-black text-emerald-600 font-mono">{successRate}%</div>
          <div className="text-[10px] text-slate-400">{totalSuccess} succeeded</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400"><span className="text-[11px] font-bold uppercase tracking-wider">Errors</span><XCircle className="h-4 w-4 text-rose-600" /></div>
          <div className="text-2xl font-black text-rose-600 font-mono">{errorRate}%</div>
          <div className="text-[10px] text-slate-400">{totalErrors} failed</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400"><span className="text-[11px] font-bold uppercase tracking-wider">Avg Latency</span><Clock className="h-4 w-4 text-amber-500" /></div>
          <div className="text-2xl font-black text-slate-900 font-mono">{avgLatency}<span className="text-xs font-normal text-slate-400">ms</span></div>
          <div className="text-[10px] text-slate-400">per routed call</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400"><span className="text-[11px] font-bold uppercase tracking-wider">Active Tools</span><Zap className="h-4 w-4 text-amber-500" /></div>
          <div className="text-2xl font-black text-slate-900 font-mono">{stats?.registeredToolsCount ?? 0}</div>
          <div className="text-[10px] text-slate-400">across active servers</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400"><span className="text-[11px] font-bold uppercase tracking-wider">Servers</span><Server className="h-4 w-4 text-purple-600" /></div>
          <div className="text-2xl font-black text-slate-900 font-mono">{stats?.activeMCPServersCount ?? 0}<span className="text-xs font-normal text-slate-400">/{stats?.totalMCPServersCount ?? 0}</span></div>
          <div className="text-[10px] text-slate-400">active / registered</div>
        </div>
      </div>

      {/* Traffic + Category */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
            <TrendingUp className="h-5 w-5 text-indigo-600" />
            <span>Request Volume & Latency (per hour)</span>
          </h3>
          {trafficData.length === 0 ? <EmptyState message="No traffic recorded yet — run a tool or workflow to populate this chart." /> : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trafficData}>
                  <defs>
                    <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.85}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="hour" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px' }} />
                  <Area type="monotone" dataKey="calls" name="Calls" stroke="#4f46e5" fillOpacity={1} fill="url(#colorCalls)" />
                  <Area type="monotone" dataKey="errors" name="Errors" stroke="#f43f5e" fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
            <Layers className="h-5 w-5 text-emerald-600" />
            <span>Traffic by Category</span>
          </h3>
          {categoryData.length === 0 ? <EmptyState message="No category traffic yet." /> : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                    {categoryData.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {categoryData.map((c: any, i: number) => (
              <span key={i} className="inline-flex items-center space-x-1 text-[10px] text-slate-600">
                <span className="w-2 h-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                <span className="font-medium">{c.name}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Top Tools + Server Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
            <Zap className="h-5 w-5 text-emerald-600" />
            <span>Most Invoked Tools</span>
          </h3>
          {topTools.length === 0 ? <EmptyState message="No tool invocations recorded yet." /> : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topTools} layout="vertical">
                  <XAxis type="number" stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                  <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={10} width={150} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px' }} />
                  <Bar dataKey="calls" name="Invocations" fill="#10b981" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
            <Server className="h-5 w-5 text-purple-600" />
            <span>Traffic by Server</span>
          </h3>
          {serverData.length === 0 ? <EmptyState message="No server traffic yet." /> : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {serverData.map((s: any) => {
                const pct = totalCalls > 0 ? (s.totalCalls / totalCalls) * 100 : 0;
                return (
                  <div key={s.serverName}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-700 truncate mr-2">{s.serverName}</span>
                      <span className="text-slate-400 font-mono shrink-0">{s.totalCalls} · {s.avgLatencyMs}ms</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: '#6366f1' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Live Execution Stream */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
          <Gauge className="h-4 w-4 text-indigo-600" />
          <span>Live Tool Call Stream</span>
          {recentExecutions.length > 0 && <span className="text-slate-400 font-mono text-xs normal-case">({recentExecutions.length} recent)</span>}
        </h3>
        {recentExecutions.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">No executions recorded yet — traffic will stream here in real time.</p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {recentExecutions.map((log: any, idx: number) => (
              <div key={idx} className="py-2.5 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center space-x-2 min-w-0">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${log.success ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  <span className="font-bold text-slate-900 truncate">{log.toolName}</span>
                  <span className="text-slate-400 truncate hidden sm:inline">{log.serverName}</span>
                </div>
                <div className="flex items-center space-x-4 text-slate-500 shrink-0">
                  <span className={log.durationMs > 5000 ? 'text-amber-600' : ''}>{log.durationMs}ms</span>
                  <span>{fmtHour(log.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
