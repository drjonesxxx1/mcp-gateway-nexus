import { mcpRegistry } from './mcpRegistry.js';
import { memoryStore } from './memory.js';
import { MCPRequest, MCPResponse } from '../types.js';

export async function handleMCPMessage(request: MCPRequest): Promise<MCPResponse> {
  const { id, method, params } = request;

  switch (method) {
    case 'initialize': {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: {
            tools: {},
            resources: {},
            prompts: {},
          },
          serverInfo: {
            name: 'do-everything-mcp-hub-server',
            version: '1.0.0',
            description: 'Self-hosted Model Context Protocol (MCP) Hub & Server Registry',
          },
        },
      };
    }

    case 'notifications/initialized': {
      return { jsonrpc: '2.0', id, result: {} };
    }

    case 'ping': {
      return { jsonrpc: '2.0', id, result: {} };
    }

    case 'tools/list': {
      const activeTools = mcpRegistry.getAllActiveTools();
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: activeTools.map(t => ({
            name: t.name,
            description: t.description,
            inputSchema: t.inputSchema,
          })),
        },
      };
    }

    case 'tools/call': {
      const { name, arguments: args = {} } = params || {};
      if (!name) {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: 'Invalid params: tool "name" is required' },
        };
      }

      const execResult = await mcpRegistry.executeServerTool(name, args);

      if (!execResult.success) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: `MCP Tool Error: ${execResult.error}` }],
            isError: true,
          },
        };
      }

      const formattedOutput =
        typeof execResult.result === 'string'
          ? execResult.result
          : JSON.stringify(execResult.result, null, 2);

      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: execResult.contentType === 'svg' ? 'text' : 'text',
              text: formattedOutput,
            },
          ],
          isError: false,
        },
      };
    }

    case 'resources/list': {
      const activeTools = mcpRegistry.getAllActiveTools();
      const servers = mcpRegistry.getServers();
      return {
        jsonrpc: '2.0',
        id,
        result: {
          resources: [
            {
              uri: 'mcp://hub/registry',
              name: 'MCP Hub Server Registry',
              description: `List of ${servers.length} registered MCP servers and custom tools`,
              mimeType: 'application/json',
            },
            {
              uri: 'memory://store',
              name: 'Agent Memory Vault',
              description: 'Long-term key-value and tag memory store for connected AI agents',
              mimeType: 'application/json',
            },
            {
              uri: 'system://status',
              name: 'Server Health & Metrics',
              description: 'Real-time metrics, uptime, registered tools count, and memory status',
              mimeType: 'application/json',
            },
            {
              uri: 'tools://catalog',
              name: 'Tool Suite Catalog',
              description: `Complete specification of all ${activeTools.length} active MCP tools`,
              mimeType: 'application/json',
            },
          ],
        },
      };
    }

    case 'resources/read': {
      const { uri } = params || {};
      let contentText = '';

      if (uri === 'mcp://hub/registry') {
        contentText = JSON.stringify(mcpRegistry.getServers(), null, 2);
      } else if (uri === 'memory://store') {
        contentText = JSON.stringify(memoryStore.list(), null, 2);
      } else if (uri === 'system://status') {
        const activeTools = mcpRegistry.getAllActiveTools();
        const servers = mcpRegistry.getServers();
        contentText = JSON.stringify(
          {
            status: 'online',
            uptimeSeconds: process.uptime(),
            memoryUsageMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
            activeMemoryItems: memoryStore.count(),
            registeredTools: activeTools.length,
            registeredServers: servers.length,
          },
          null,
          2
        );
      } else if (uri === 'tools://catalog') {
        contentText = JSON.stringify(mcpRegistry.getAllActiveTools(), null, 2);
      } else {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: `Resource URI not found: ${uri}` },
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: contentText,
            },
          ],
        },
      };
    }

    case 'prompts/list': {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          prompts: [
            {
              name: 'web-research',
              description: 'Scrapes, searches, and synthesizes web content into a structured research memo.',
              arguments: [{ name: 'topic', description: 'Target research topic or URL', required: true }],
            },
            {
              name: 'data-transform',
              description: 'Converts unstructured input data into CSV/JSON with hashes and clean metadata.',
              arguments: [{ name: 'data', description: 'Raw input data string', required: true }],
            },
            {
              name: 'visual-chart',
              description: 'Generates an SVG chart visualization for data points.',
              arguments: [{ name: 'title', description: 'Chart header title', required: true }],
            },
          ],
        },
      };
    }

    case 'prompts/get': {
      const { name, arguments: promptArgs = {} } = params || {};
      if (name === 'web-research') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            description: 'Web Research Prompt',
            messages: [
              {
                role: 'user',
                content: {
                  type: 'text',
                  text: `Please conduct deep research on "${promptArgs.topic}". Use the web_scrape_markdown and web_search_gemini tools to gather sources, extract key points, and store findings in memory_store_set.`,
                },
              },
            ],
          },
        };
      } else if (name === 'data-transform') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            description: 'Data Transform Prompt',
            messages: [
              {
                role: 'user',
                content: {
                  type: 'text',
                  text: `Transform this data into clean structured JSON and generate a SHA-256 fingerprint hash: "${promptArgs.data}". Use data_converter and crypto_hash_generator.`,
                },
              },
            ],
          },
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32602, message: `Prompt "${name}" not found.` },
      };
    }

    default:
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      };
  }
}
