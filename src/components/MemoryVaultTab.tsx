import React from 'react';
import { Database, Search, Plus, Trash2, Tag, RefreshCw, Key, Clock, Bot, Download, Upload, Check } from 'lucide-react';
import { MemoryItem } from '../types';

export const MemoryVaultTab: React.FC = () => {
  const [items, setItems] = React.useState<MemoryItem[]>([]);
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [selectedTag, setSelectedTag] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);

  // New item modal state
  const [showAddModal, setShowAddModal] = React.useState<boolean>(false);
  const [newKey, setNewKey] = React.useState<string>('');
  const [newValue, setNewValue] = React.useState<string>('');
  const [newTags, setNewTags] = React.useState<string>('');
  const [newAgentId, setNewAgentId] = React.useState<string>('agent-1');

  const fetchMemories = async () => {
    setLoading(true);
    try {
      let url = '/api/v1/memory';
      const params = new URLSearchParams();
      if (searchQuery) params.append('query', searchQuery);
      if (selectedTag) params.append('tag', selectedTag);
      if (params.toString()) url += `?${params.toString()}`;

      const res = await fetch(url);
      const data = await res.json();
      setItems(data.items || []);
    } catch (err) {
      console.error('Failed to fetch memory vault:', err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchMemories();
  }, [searchQuery, selectedTag]);

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey || !newValue) return;

    let parsedVal: any = newValue;
    try {
      parsedVal = JSON.parse(newValue);
    } catch {
      // keep raw string
    }

    const tagList = newTags
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    try {
      await fetch('/api/v1/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: newKey,
          value: parsedVal,
          tags: tagList,
          agentId: newAgentId,
        }),
      });

      setNewKey('');
      setNewValue('');
      setNewTags('');
      setShowAddModal(false);
      fetchMemories();
    } catch (err) {
      console.error('Failed to store memory:', err);
    }
  };

  const handleDelete = async (key: string) => {
    if (!confirm(`Are you sure you want to delete memory key "${key}"?`)) return;
    try {
      await fetch(`/api/v1/memory/${key}`, { method: 'DELETE' });
      fetchMemories();
    } catch (err) {
      console.error('Failed to delete memory:', err);
    }
  };

  const exportJSON = () => {
    const jsonStr = JSON.stringify(items, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agent_memory_vault_${Date.now()}.json`;
    a.click();
  };

  const allTags = Array.from(new Set(items.flatMap(i => i.tags || [])));

  return (
    <div className="space-y-6">
      {/* Header & Action Controls */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
              <Database className="h-6 w-6 text-indigo-600" />
              <span>Agent Long-Term Memory Vault</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Persistent key-value and document store used by connected AI agents for cross-session context retention.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowAddModal(true)}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs sm:text-sm transition-all flex items-center space-x-1.5 shadow-sm shadow-indigo-200"
            >
              <Plus className="h-4 w-4" />
              <span>Add Memory</span>
            </button>
            <button
              onClick={exportJSON}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs sm:text-sm transition-colors border border-slate-200 flex items-center space-x-1.5"
            >
              <Download className="h-4 w-4" />
              <span>Export</span>
            </button>
            <button
              onClick={fetchMemories}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors border border-slate-200"
              title="Refresh Vault"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search keys, tags, or content..."
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {allTags.length > 0 && (
            <div className="flex items-center space-x-1.5 overflow-x-auto w-full py-1">
              <span className="text-xs font-semibold text-slate-500 mr-1">Tags:</span>
              <button
                onClick={() => setSelectedTag('')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  selectedTag === '' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All
              </button>
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(tag)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    selectedTag === tag ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Memory Items List */}
      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
            <Database className="h-10 w-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No memory records found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Agents can store long-term context using the <code className="bg-slate-100 px-1.5 py-0.5 rounded text-indigo-600 font-mono">memory_store_set</code> tool or you can add one manually.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map(item => (
              <div key={item.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3 relative group">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <Key className="h-4 w-4 text-indigo-600" />
                      <h4 className="text-sm font-bold font-mono text-slate-900">{item.key}</h4>
                    </div>
                    <div className="flex items-center space-x-3 text-[11px] text-slate-500">
                      <span className="flex items-center space-x-1">
                        <Bot className="h-3 w-3 text-slate-400" />
                        <span>{item.agentId || 'agent'}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        <span>{new Date(item.updatedAt).toLocaleTimeString()}</span>
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDelete(item.key)}
                    className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                    title="Delete Memory"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Content Box */}
                <div className="p-3 bg-slate-900 text-emerald-400 rounded-xl text-xs font-mono overflow-x-auto max-h-40">
                  <pre className="whitespace-pre-wrap">{typeof item.value === 'string' ? item.value : JSON.stringify(item.value, null, 2)}</pre>
                </div>

                {/* Tags */}
                {item.tags && item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.tags.map(t => (
                      <span key={t} className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 text-indigo-700">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Memory Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Add Memory Record</h3>

            <form onSubmit={handleAddMemory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Key Identifier</label>
                <input
                  type="text"
                  required
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  placeholder="e.g. user_project_summary"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Value (Text or JSON string)</label>
                <textarea
                  rows={4}
                  required
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  placeholder='e.g. {"status": "active", "topic": "AI Studio Integration"}'
                  className="w-full p-3 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    placeholder="e.g. config, project"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Agent ID</label>
                  <input
                    type="text"
                    value={newAgentId}
                    onChange={(e) => setNewAgentId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
