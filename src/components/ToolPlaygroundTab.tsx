import React from 'react';
import { Wrench, Play, Search, Copy, Check, Code, Clock, Terminal, Sparkles } from 'lucide-react';
import { TOOLS } from '../server/tools/index';
import { ToolDefinition, ToolExecutionResult, ToolParameterSchema } from '../types';

export const ToolPlaygroundTab: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = React.useState<string>('all');
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [selectedTool, setSelectedTool] = React.useState<ToolDefinition>(TOOLS[0]);

  const [formValues, setFormValues] = React.useState<Record<string, any>>({});
  const [executionResult, setExecutionResult] = React.useState<ToolExecutionResult | null>(null);
  const [executing, setExecuting] = React.useState<boolean>(false);
  const [copiedCurl, setCopiedCurl] = React.useState<boolean>(false);

  const categories = [
    { id: 'all', label: 'All Tools' },
    { id: 'web', label: 'Web & Scraping' },
    { id: 'code', label: 'Code & Math' },
    { id: 'data', label: 'Data & Crypto' },
    { id: 'media', label: 'Charts & Media' },
    { id: 'memory', label: 'Memory & AI' },
    { id: 'network', label: 'Network & Utils' },
  ];

  // Initialize form default values when selectedTool changes
  React.useEffect(() => {
    const defaults: Record<string, any> = {};
    if (selectedTool && selectedTool.inputSchema && selectedTool.inputSchema.properties) {
      (Object.entries(selectedTool.inputSchema.properties) as [string, ToolParameterSchema][]).forEach(([key, prop]) => {
        if (prop.enum && prop.enum.length > 0) {
          defaults[key] = prop.enum[0];
        } else if (prop.type === 'number') {
          defaults[key] = 0;
        } else if (prop.type === 'array') {
          defaults[key] = [];
        } else if (prop.type === 'object') {
          defaults[key] = {};
        } else {
          defaults[key] = '';
        }
      });

      // Sample defaults for better instant testing demo
      if (selectedTool.name === 'web_scrape_markdown') {
        defaults['url'] = 'https://news.ycombinator.com';
      } else if (selectedTool.name === 'math_evaluator') {
        defaults['operation'] = 'eval';
        defaults['expression'] = 'Math.sqrt(256) * 12 + Math.pow(2, 8)';
      } else if (selectedTool.name === 'chart_generator') {
        defaults['title'] = 'Monthly Sales Performance';
        defaults['chartType'] = 'bar';
        defaults['labels'] = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];
        defaults['values'] = [120, 190, 300, 250, 420];
      } else if (selectedTool.name === 'qr_barcode_generator') {
        defaults['text'] = 'https://github.com';
        defaults['size'] = 220;
      } else if (selectedTool.name === 'crypto_hash_generator') {
        defaults['algorithm'] = 'sha256';
        defaults['input'] = 'Do Everything API Secret Key';
      } else if (selectedTool.name === 'encoder_decoder') {
        defaults['action'] = 'base64_encode';
        defaults['input'] = 'Model Context Protocol 2024-11-05';
      } else if (selectedTool.name === 'execute_js') {
        defaults['code'] = 'const numbers = [10, 20, 30, 40];\nconsole.log("Sum:", numbers.reduce((a,b) => a+b, 0));\nreturn "Calculation finished successfully";';
      } else if (selectedTool.name === 'memory_store_set') {
        defaults['key'] = 'agent_preference_theme';
        defaults['value'] = { mode: 'dark', fontSize: '14px', autoSave: true };
        defaults['tags'] = ['preferences', 'ui'];
      }
    }
    setFormValues(defaults);
    setExecutionResult(null);
  }, [selectedTool]);

  const filteredTools = TOOLS.filter(t => {
    const matchesCat = selectedCategory === 'all' || t.category === selectedCategory;
    const matchesQuery =
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const handleInputChange = (key: string, value: any, type?: string) => {
    if (type === 'number') {
      setFormValues(prev => ({ ...prev, [key]: Number(value) }));
    } else if (type === 'array' && typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        setFormValues(prev => ({ ...prev, [key]: parsed }));
      } catch {
        // Fallback comma split
        setFormValues(prev => ({ ...prev, [key]: value.split(',').map(s => s.trim()) }));
      }
    } else {
      setFormValues(prev => ({ ...prev, [key]: value }));
    }
  };

  const handleExecute = async () => {
    setExecuting(true);
    setExecutionResult(null);
    try {
      const res = await fetch(`/api/v1/tools/${selectedTool.name}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formValues),
      });
      const data: ToolExecutionResult = await res.json();
      setExecutionResult(data);
    } catch (err: any) {
      setExecutionResult({
        success: false,
        toolName: selectedTool.name,
        result: null,
        error: err.message || 'Execution failed',
        executionTimeMs: 0,
      });
    } finally {
      setExecuting(false);
    }
  };

  const generateCurl = () => {
    const baseUrl = window.location.origin;
    return `curl -X POST "${baseUrl}/api/v1/tools/${selectedTool.name}" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(formValues, null, 2)}'`;
  };

  const copyCurl = () => {
    navigator.clipboard.writeText(generateCurl());
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Search & Category Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools..."
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 w-full">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Grid: Tool List vs Execution Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tool List Sidebar */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden max-h-[680px] flex flex-col">
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Available Tools ({filteredTools.length})
            </span>
          </div>

          <div className="divide-y divide-slate-100 overflow-y-auto">
            {filteredTools.map(t => {
              const isSelected = selectedTool.name === t.name;
              return (
                <button
                  key={t.name}
                  onClick={() => setSelectedTool(t)}
                  className={`w-full text-left p-3.5 transition-all flex items-start space-x-3 ${
                    isSelected ? 'bg-indigo-50/70 border-l-4 border-indigo-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="p-2 rounded-lg bg-slate-100 text-slate-700 mt-0.5">
                    <Wrench className="h-4 w-4 text-indigo-600" />
                  </div>
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold font-mono text-slate-900 truncate">{t.name}</span>
                      <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                        {t.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-snug">{t.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Execution Sandbox Form & Output */}
        <div className="lg:col-span-8 space-y-6">
          {/* Tool Definition Header */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-lg font-bold font-mono text-slate-900">{selectedTool.name}</h3>
                  <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800 uppercase">
                    {selectedTool.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{selectedTool.description}</p>
              </div>

              <button
                onClick={copyCurl}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors border border-slate-200"
              >
                {copiedCurl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Code className="h-3.5 w-3.5" />}
                <span>{copiedCurl ? 'Copied cURL' : 'Copy cURL'}</span>
              </button>
            </div>

            {/* Dynamic Form Parameters */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Input Arguments</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedTool.inputSchema &&
                  selectedTool.inputSchema.properties &&
                  (Object.entries(selectedTool.inputSchema.properties) as [string, ToolParameterSchema][]).map(([key, prop]) => {
                    const isRequired = selectedTool.inputSchema.required?.includes(key);
                    return (
                      <div key={key} className={prop.type === 'object' || key === 'code' || key === 'text' || key === 'originalText' ? 'sm:col-span-2' : ''}>
                        <label className="block text-xs font-semibold text-slate-800 mb-1">
                          <span className="font-mono text-indigo-700">{key}</span>
                          {isRequired && <span className="text-rose-500 ml-1">*</span>}
                          <span className="text-slate-400 text-[11px] font-normal ml-2">({prop.type})</span>
                        </label>

                        {prop.description && (
                          <p className="text-[11px] text-slate-500 mb-1.5">{prop.description}</p>
                        )}

                        {prop.enum && prop.enum.length > 0 ? (
                          <select
                            value={formValues[key] || prop.enum[0]}
                            onChange={(e) => handleInputChange(key, e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                          >
                            {prop.enum.map(opt => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : key === 'code' || key === 'originalText' || key === 'modifiedText' ? (
                          <textarea
                            rows={4}
                            value={formValues[key] || ''}
                            onChange={(e) => handleInputChange(key, e.target.value)}
                            className="w-full p-3 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                          />
                        ) : prop.type === 'array' || prop.type === 'object' ? (
                          <input
                            type="text"
                            value={
                              typeof formValues[key] === 'object'
                                ? JSON.stringify(formValues[key])
                                : formValues[key] || ''
                            }
                            onChange={(e) => handleInputChange(key, e.target.value, prop.type)}
                            placeholder={prop.type === 'array' ? 'JSON array or comma separated' : 'JSON string'}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        ) : (
                          <input
                            type={prop.type === 'number' ? 'number' : 'text'}
                            value={formValues[key] !== undefined ? formValues[key] : ''}
                            onChange={(e) => handleInputChange(key, e.target.value, prop.type)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        )}
                      </div>
                    );
                  })}
              </div>

              <button
                onClick={handleExecute}
                disabled={executing}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-md shadow-indigo-200 flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {executing ? (
                  <span>Executing Tool...</span>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>Run Tool Request</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Execution Result Display */}
          {executionResult && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      executionResult.success ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  ></span>
                  <h4 className="text-sm font-bold text-slate-900">
                    Execution Result: {executionResult.success ? 'SUCCESS' : 'ERROR'}
                  </h4>
                </div>

                <div className="flex items-center space-x-2 text-xs font-mono text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{executionResult.executionTimeMs} ms</span>
                </div>
              </div>

              {executionResult.error ? (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-mono">
                  {executionResult.error}
                </div>
              ) : executionResult.contentType === 'svg' ? (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col items-center justify-center space-y-4">
                  <div
                    className="max-w-md w-full overflow-hidden shadow-sm rounded-lg"
                    dangerouslySetInnerHTML={{ __html: executionResult.result }}
                  />
                  <details className="w-full text-xs">
                    <summary className="cursor-pointer text-indigo-600 font-semibold mb-2">View Raw SVG Code</summary>
                    <pre className="p-3 bg-slate-900 text-indigo-300 rounded-lg text-[11px] font-mono overflow-x-auto">
                      {executionResult.result}
                    </pre>
                  </details>
                </div>
              ) : executionResult.contentType === 'markdown' ? (
                <div className="p-4 bg-slate-900 text-slate-100 rounded-xl text-xs font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {executionResult.result}
                </div>
              ) : (
                <div className="p-4 bg-slate-900 text-emerald-400 rounded-xl text-xs font-mono overflow-x-auto max-h-96">
                  <pre>{JSON.stringify(executionResult.result, null, 2)}</pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
