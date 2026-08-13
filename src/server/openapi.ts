import { TOOLS } from './tools/index.js';

export function generateOpenAPISpec(baseUrl: string) {
  const paths: Record<string, any> = {
    '/api/v1/system/status': {
      get: {
        summary: 'Get Server Status and Metrics',
        description: 'Returns real-time health, uptime, request counters, active memory count, and tool stats.',
        responses: {
          '200': {
            description: 'Successful health check response',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'healthy' },
                    uptimeSeconds: { type: 'number', example: 1240 },
                    totalRequests: { type: 'number', example: 85 },
                    activeMemoryItems: { type: 'number', example: 12 },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/mcp': {
      post: {
        summary: 'MCP JSON-RPC 2.0 Endpoint',
        description: 'Model Context Protocol endpoint handling initialize, tools/list, tools/call, resources/list, resources/read, prompts/list, etc.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  jsonrpc: { type: 'string', example: '2.0' },
                  id: { type: 'integer', example: 1 },
                  method: { type: 'string', example: 'tools/call' },
                  params: { type: 'object' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'MCP JSON-RPC Response' },
        },
      },
    },
    '/api/v1/tools': {
      get: {
        summary: 'List All Tools',
        description: 'Returns metadata and input JSON schemas for all 18+ built-in tools.',
        responses: {
          '200': { description: 'Array of tool definitions' },
        },
      },
    },
  };

  // Generate dynamic REST paths for each tool under /api/v1/tools/{toolName}
  TOOLS.forEach(tool => {
    paths[`/api/v1/tools/${tool.name}`] = {
      post: {
        summary: `Execute ${tool.name}`,
        description: tool.description,
        tags: [tool.category.toUpperCase()],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: tool.inputSchema,
            },
          },
        },
        responses: {
          '200': {
            description: 'Tool execution result payload',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    toolName: { type: 'string' },
                    result: { type: 'object' },
                    executionTimeMs: { type: 'number' },
                  },
                },
              },
            },
          },
        },
      },
    };
  });

  return {
    openapi: '3.0.3',
    info: {
      title: 'Do Everything API & MCP Server',
      version: '1.0.0',
      description: 'Self-hosted API providing web scraping, code execution, data conversion, chart generation, memory vault, and network tools for AI Agents and MCP clients.',
    },
    servers: [
      {
        url: baseUrl,
        description: 'Self-Hosted Server Instance',
      },
    ],
    paths,
  };
}
