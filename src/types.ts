/**
 * Common Types for Do Everything API & MCP Server
 */

export interface ToolParameterSchema {
  type: string;
  description?: string;
  enum?: string[];
  items?: Record<string, any>;
  properties?: Record<string, any>;
  required?: string[];
}

export interface ToolDefinition {
  name: string;
  description: string;
  category: 'web' | 'code' | 'data' | 'media' | 'memory' | 'network' | 'custom' | 'dev';
  inputSchema: {
    type: 'object';
    properties: Record<string, ToolParameterSchema>;
    required?: string[];
  };
}

export interface MCPServerDefinition {
  id: string;
  name: string;
  description: string;
  type: 'builtin' | 'remote_http' | 'custom_script' | 'webhook' | 'runner_process';
  category: 'web' | 'code' | 'data' | 'media' | 'memory' | 'network' | 'custom' | 'dev';
  enabled: boolean;
  endpointUrl?: string; // For remote_http
  headers?: Record<string, string>; // Headers / auth for remote_http
  // Road Sign marker for remote or external host MCPs
  roadSign?: {
    isRoadSign: boolean;
    signpostTitle: string; // e.g. "LOOK HERE: Windows Workstation MCP"
    targetHostLocation: string; // e.g. "http://192.168.1.120:8080/mcp"
    directionsInstructions: string; // Instructions for how this MCP is reached / credentials required
    credentialKeys?: Record<string, string>; // e.g. API Keys, Bearer Tokens, Secret headers
    osPlatform?: 'windows' | 'macos' | 'linux' | 'cloud' | 'docker';
  };
  // Package Manager & Process runner configuration
  runnerConfig?: {
    packageManager: 'bunx' | 'npx' | 'uvx' | 'python' | 'npm' | 'binary';
    packageNameOrCommand: string; // e.g. "@modelcontextprotocol/server-filesystem" or "mcp-server-git"
    args?: string[];
    env?: Record<string, string>;
    cwd?: string;
  };
  webhookConfig?: {
    url: string;
    method: 'GET' | 'POST' | 'PUT';
    headers?: Record<string, string>;
    bodyTemplate?: string; // JSON template string with {{param}} replacements
  };
  customScript?: string; // For custom_script JS execution (args) => { ... }
  tools: ToolDefinition[]; // Tools offered by this MCP server
  healthStatus?: 'healthy' | 'unreachable' | 'disabled' | 'unknown';
  lastPingMs?: number;
  lastPingAt?: string;
  isPreset?: boolean;
  icon?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ToolExecutionResult {
  success: boolean;
  toolName: string;
  result: any;
  executionTimeMs: number;
  error?: string;
  contentType?: 'text' | 'json' | 'markdown' | 'svg' | 'image';
}

// MCP JSON-RPC Types
export interface MCPRequest {
  jsonrpc: '2.0';
  id?: string | number;
  method: string;
  params?: any;
}

export interface MCPResponse {
  jsonrpc: '2.0';
  id?: string | number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export interface MemoryItem {
  id: string;
  key: string;
  value: any;
  tags: string[];
  agentId?: string;
  createdAt: string;
  updatedAt: string;
  ttlSeconds?: number;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR';
  category: 'MCP' | 'REST' | 'SYSTEM' | 'TOOL' | 'AI' | 'SECURITY';
  source: string;
  message: string;
  details?: any;
  durationMs?: number;
}

export interface ToolUsageMetric {
  toolName: string;
  serverName: string;
  serverId: string;
  category: string;
  totalCalls: number;
  successCount: number;
  errorCount: number;
  totalDurationMs: number;
  avgDurationMs: number;
  lastExecutedAt?: string;
  lastError?: string;
}

export interface RouterUsageReport {
  totalRoutedCalls: number;
  totalSuccess: number;
  totalErrors: number;
  avgLatencyMs: number;
  toolMetrics: ToolUsageMetric[];
  trafficByHour: { hour: string; count: number; latency: number }[];
}

export interface ServerStats {
  status: 'healthy' | 'degraded' | 'offline';
  uptimeSeconds: number;
  totalRequests: number;
  mcpRequests: number;
  restRequests: number;
  activeMemoryItems: number;
  registeredToolsCount: number;
  activeMCPServersCount: number;
  totalMCPServersCount: number;
  avgLatencyMs: number;
  memoryUsageMb: number;
  llmProvider: string;
  llmModel: string;
  llmHost: string;
}

export interface AgentAutoSetupResponse {
  hubName: string;
  version: string;
  sseEndpoint: string;
  mcpRpcEndpoint: string;
  activeToolsCount: number;
  activeServersCount: number;
  installedPackages: {
    name: string;
    packageManager: 'bunx' | 'npx' | 'uvx' | 'python' | 'npm';
    status: 'ready' | 'running' | 'available';
  }[];
  roadSignsCount: number;
  supportedProtocols: string[];
  quickConnectInstructions: string;
}

export interface MCPCreationSkill {
  id: string;
  name: string;
  category: string;
  description: string;
  systemPrompt: string;
  codeTemplate: string;
  schemaExample: any;
}



