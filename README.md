# ⚡ Omninexus — MCP Gateway & Hub

**One endpoint. Every tool. Zero cloud lock-in.**

A self-hosted **universal MCP gateway** that aggregates your entire AI toolchain into a single source of truth. Route any agent — Claude, Cursor, Hermes, custom — through one local endpoint and unlock **800+ live tools** across **86 MCP servers**, with road signs to remote hosts, a memory vault, an agent security gateway, and a prompt-to-tool studio. Runs 100% on your hardware.

<p align="center">
  <img src="assets/hub-overview.png" alt="Omninexus MCP Hub Overview" width="90%" />
</p>

<div align="center">

![License](https://img.shields.io/badge/license-MIT-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6)
![React](https://img.shields.io/badge/React-19-61dafb)
![Local LLM](https://img.shields.io/badge/LLM-local%20Ollama-green)
![MCP](https://img.shields.io/badge/MCP-86%20servers%20%2F%20823%20tools-orange)

</div>

---

## 🚀 Why Omninexus

Most MCP setups are a pile of loose servers bolted to one client. Omninexus is the **router** in front of all of them — a single, self-hosted control plane that:

- **Aggregates** every MCP server into one registry with live health, latency, and tool counts
- **Exposes** them over REST, MCP JSON-RPC 2.0, *and* SSE — so *any* agent can plug in
- **Secures** access with scoped keys, rate limiting, and optional Bearer enforcement
- **Remembers** across sessions with a tagged memory vault
- **Generates** new MCP tools from natural-language prompts via local AI

No cloud, no per-seat fees, no vendor lock-in. Your tools, your box.

## ✨ The Dashboard

<p align="center">
  <img src="assets/router-analytics.png" alt="Router performance & tool audit" width="90%" />
</p>

Live traffic, per-category usage, request volume, latency curves, and a "most-invoked tools" leaderboard — all from the built-in observability layer.

## 📊 What's Inside

| | |
|---|---|
| 🧩 **86 MCP servers** | Registry with full CRUD, import/export, toggle, ping, and health |
| 🔧 **823 aggregated tools** | Web scraping, JS execution, math, charting, crypto, weather, HackerNews, GPU/Ollama delegation, and a 24-tool "do-everything" core suite |
| 🚦 **Road Signs** | Authoritative signposts that point agents at remote hosts (Windows workstation, GPU cluster, macOS) with auto-injected credentials |
| 🧠 **Memory Vault** | Key/value store with tags, TTL, search, and per-agent attribution |
| 🔐 **Security Gateway** | Scoped access keys, rate limiting, optional Bearer-token enforcement |
| 🔗 **Workflow Pipelines** | Compose and execute multi-tool chains |
| 🪄 **AI Tool Studio** | Generate MCP tool configs from natural-language prompts (local Ollama) |
| 📡 **Three transports** | MCP JSON-RPC 2.0, SSE stream, and REST v1 |

## ⚡ Quick Start

```bash
git clone https://github.com/drjonesxxx1/mcp-gateway-nexus.git
cd mcp-gateway-nexus
npm install
npm run build
NODE_ENV=production node dist/server.cjs   # → http://localhost:3000
```

Development with HMR:

```bash
npm run dev
```

## 🔌 Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/v1/system/status` | Health, uptime, tool/server counts |
| `GET /api/v1/tools` | Full tool catalog |
| `POST /api/v1/tools/:name` | Execute a tool over REST |
| `GET /api/v1/mcp/servers` | MCP server registry CRUD |
| `POST /mcp` | MCP JSON-RPC 2.0 endpoint |
| `GET /mcp/sse` | MCP Server-Sent Events stream |
| `GET /openapi.json` | OpenAPI 3.0 spec |
| `GET /api/v1/memory` | Memory vault |

## ⚙️ Configuration

AI features (tool generation, web-search synthesis, summarization) run on a **local Ollama model** — no cloud API key required.

| Variable | Default |
|----------|---------|
| `OLLAMA_HOST` | `http://localhost:11434` |
| `OLLAMA_MODEL` | `gemma4:26b` |

Copy `.env.example` → `.env` to configure `GEMINI_API_KEY` for the AI Tool Studio (optional — local Ollama is the default).

## 🧱 Stack

**React 19 · Vite 6 · Express 4 · TypeScript · Tailwind CSS 4 · Recharts · Ollama**

---

💛 Support the project: [Buy Me a Coffee](https://buymeacoffee.com/r26xrthzttg)
