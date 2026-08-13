import React from 'react';
import { Activity, RefreshCw, Search, CheckCircle, AlertTriangle, XCircle, Info, Clock, Terminal } from 'lucide-react';
import { SystemLog } from '../types';

export const ActivityLogsTab: React.FC = () => {
  const [logs, setLogs] = React.useState<SystemLog[]>([]);
  const [filterLevel, setFilterLevel] = React.useState<string>('ALL');
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const [expandedLogId, setExpandedLogId] = React.useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/system/logs');
      const data = await res.json();
      setLogs(data || []);
    } catch (err) {
      console.error('Failed to fetch activity logs:', err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 3000); // Poll every 3s
    return () => clearInterval(interval);
  }, []);

  const filteredLogs = logs.filter(log => {
    const matchesLevel = filterLevel === 'ALL' || log.level === filterLevel;
    const matchesSearch =
      log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesLevel && matchesSearch;
  });

  const getLevelBadge = (level: string) => {
    switch (level) {
      case 'SUCCESS':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle className="h-3 w-3 mr-1" /> SUCCESS
          </span>
        );
      case 'ERROR':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
            <XCircle className="h-3 w-3 mr-1" /> ERROR
          </span>
        );
      case 'WARN':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
            <AlertTriangle className="h-3 w-3 mr-1" /> WARN
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-800">
            <Info className="h-3 w-3 mr-1" /> INFO
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
              <Activity className="h-6 w-6 text-indigo-600" />
              <span>Real-Time System & MCP Activity Monitor</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Live stream of MCP JSON-RPC protocol calls, REST tool executions, and system events.
            </p>
          </div>

          <button
            onClick={fetchLogs}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors border border-slate-200 flex items-center space-x-1.5 text-xs font-semibold"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Stream</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search activity logs..."
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center space-x-1.5">
            {['ALL', 'SUCCESS', 'INFO', 'WARN', 'ERROR'].map(lvl => (
              <button
                key={lvl}
                onClick={() => setFilterLevel(lvl)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filterLevel === lvl ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Log Feed Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs font-mono">
            No activity logs match the selected filters.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 font-mono text-xs">
            {filteredLogs.map(log => {
              const isExpanded = expandedLogId === log.id;
              return (
                <div key={log.id} className="p-4 hover:bg-slate-50 transition-colors space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center space-x-2.5">
                      {getLevelBadge(log.level)}
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                        {log.category}
                      </span>
                      <span className="text-slate-900 font-semibold">{log.message}</span>
                    </div>

                    <div className="flex items-center space-x-3 text-slate-500 text-[11px]">
                      {log.durationMs !== undefined && (
                        <span className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>{log.durationMs}ms</span>
                        </span>
                      )}
                      <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                      {log.details && (
                        <button
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                          className="text-indigo-600 hover:underline font-semibold"
                        >
                          {isExpanded ? 'Hide Payload' : 'View Payload'}
                        </button>
                      )}
                    </div>
                  </div>

                  {isExpanded && log.details && (
                    <div className="mt-2 p-3 bg-slate-900 text-indigo-300 rounded-xl overflow-x-auto text-[11px]">
                      <pre>{JSON.stringify(log.details, null, 2)}</pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
