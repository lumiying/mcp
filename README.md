# LumiYing MCP Server & Agent Skill
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-lumiying-mcp-12d1898b/badge.svg)](https://www.tensorblock.co/mcp/servers/github-lumiying-mcp-12d1898b)


Connect AI assistants and coding agents (**Claude**, **ChatGPT**, **Codex**, **Claude Code**, **Cursor**, **OpenClaw**) directly to **LumiYing** to generate AI videos and images across **30+ leading video & image models** (**Seedance 2.6**, **Kling 4.5 Preview**, **Wan 3.0**, **HappyWan**, **MAGI-2**, **Nano Banana 3**, **Seedream 5.5**, **GPT Image 2.6**, **Midjourney**, and more) under your existing LumiYing plan.

- Website: [LumiYing](https://lumiying.com) · [LumiYing AI Video Generator](https://lumiying.com/tools/ai-video-generator)
- MCP Setup Docs: [LumiYing MCP](https://lumiying.com/mcp)
- REST API Overview: [LumiYing REST API](https://lumiying.com/api)
- Interactive OpenAPI Reference: [API Docs](https://lumiying.com/api/docs)
- Manage API Keys & Connected MCP Apps: [Account Settings](https://lumiying.com/account?tab=api-keys)
- Plans & Credits: [Pricing](https://lumiying.com/pricing)

## 1. Remote Streamable HTTP MCP (OAuth 2.1 — No API Key Required)

**Endpoint:** `https://lumiying.com/api/mcp`  
**Authentication:** OAuth 2.1 with PKCE (sign in with your LumiYing account once; no API key to copy or rotate)

### Claude / ChatGPT / Codex (Custom Connector)

Add a custom connector with URL `https://lumiying.com/api/mcp`, click **Connect**, and sign in with your LumiYing account.

### Claude Code

```bash
claude mcp add --transport http lumiying https://lumiying.com/api/mcp
```

Then run `/mcp` inside Claude Code to sign in via browser OAuth.

### Cursor (`~/.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "lumiying": {
      "url": "https://lumiying.com/api/mcp"
    }
  }
}
```

### Codex CLI (`~/.codex/config.toml`)

```toml
[mcp_servers.lumiying]
url = "https://lumiying.com/api/mcp"
```

### Legacy stdio Clients (via `mcp-remote`)

```json
{
  "mcpServers": {
    "lumiying": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://lumiying.com/api/mcp"]
    }
  }
}
```

## 2. Install the Companion Agent Skill

```bash
npx skills add lumiying/mcp
```

The skill lives at [`skills/lumiying/SKILL.md`](./skills/lumiying/SKILL.md) and teaches agents model selection, first-frame-to-video pipelines, local media uploading, and clean async polling.

## 3. REST API Local File Upload Helper

When using the REST API (`/api/v1/*`) from scripts with an API key, upload any local image, video, or audio file to `https://cdn.lumiying.com` in one command:

```bash
LUMIYING_API_KEY=lm_live_... npx -y github:lumiying/mcp upload ./keyframe.png
```

## Available MCP Tools

| Tool | Description |
| --- | --- |
| `list_models` | List available image & video models, resolutions, durations, and credit prices |
| `get_balance` | Check credit balance, tier, concurrency limit, and paid access status |
| `create_upload_url` | Get a presigned PUT URL to upload reference media to `cdn.lumiying.com` |
| `generate_image` | Submit async image generation (`nano-banana-3`, `gpt-image-2-6`, `seedream-5-5`, etc.) |
| `generate_video` | Submit async video generation (`seedance-2-6`, `kling-4-5-preview`, `wan-3-0`, `happywan`, `magi-2`, etc.) |
| `get_generation` | Poll job status (`pending`, `processing`, `completed`, `failed`) and output URLs |

## Access Policy

- **MCP (`/api/mcp`)** uses **OAuth 2.1** (sign in with your LumiYing account; revoke anytime from Account Settings). No API key is needed for MCP.
- **REST API (`/api/v1/*`)** uses personal **API keys** (`Authorization: Bearer lm_live_...`).
- Both MCP and the REST API are available on **Pro** and **Ultra** plans (as well as legacy paid accounts); Free and Lite accounts are not eligible ([Pricing](https://lumiying.com/pricing)).
- Uploading local media via `/api/v1/uploads` or `create_upload_url` requires a positive credit balance (`balance > 0`); unreferenced uploads auto-expire after 7 days.
- Failed generations refund credits automatically.
