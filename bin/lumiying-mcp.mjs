#!/usr/bin/env node

import { readFile, stat } from "node:fs/promises";
import { basename, extname } from "node:path";
import { createInterface } from "node:readline";

const DEFAULT_BASE_URL = "https://lumiying.com";
const baseUrl = (process.env.LUMIYING_API_BASE_URL || DEFAULT_BASE_URL).replace(
  /\/+$/,
  "",
);
const apiKey = (process.env.LUMIYING_API_KEY || "").trim();

const MIME_BY_EXT = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
};

function requireApiKey() {
  if (!apiKey) {
    process.stderr.write(
      "Missing LUMIYING_API_KEY environment variable. Create one at https://lumiying.com/account?tab=api-keys\n",
    );
    process.exit(1);
  }
}

async function uploadLocalFile(filePath) {
  requireApiKey();
  if (!filePath) {
    process.stderr.write("Usage: lumiying-mcp upload <path-to-media-file>\n");
    process.exit(1);
  }

  const info = await stat(filePath);
  const ext = extname(filePath).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    process.stderr.write(
      `Unsupported file extension '${ext}'. Supported: ${Object.keys(MIME_BY_EXT).join(", ")}\n`,
    );
    process.exit(1);
  }

  const presignRes = await fetch(`${baseUrl}/api/v1/uploads`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      filename: basename(filePath),
      contentType,
      sizeBytes: info.size,
    }),
  });

  const presignJson = await presignRes.json();
  if (!presignRes.ok) {
    process.stderr.write(`${JSON.stringify(presignJson, null, 2)}\n`);
    process.exit(1);
  }

  const { uploadUrl, publicUrl, headers } = presignJson.data;
  const bytes = await readFile(filePath);
  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers,
    body: bytes,
  });

  if (!putRes.ok) {
    process.stderr.write(
      `Upload failed with HTTP ${putRes.status}: ${await putRes.text()}\n`,
    );
    process.exit(1);
  }

  process.stdout.write(`${JSON.stringify({ publicUrl }, null, 2)}\n`);
}

function extractSseJsonFrames(rawText) {
  const frames = [];
  for (const line of rawText.split(/\r?\n/)) {
    if (line.startsWith("data: ")) {
      const payload = line.slice(6).trim();
      if (payload) frames.push(payload);
    }
  }
  return frames;
}

async function forwardJsonRpcLine(line) {
  let parsed;
  try {
    parsed = JSON.parse(line);
  } catch {
    return;
  }

  const isNotification =
    parsed && typeof parsed === "object" && !("id" in parsed);

  try {
    const res = await fetch(`${baseUrl}/api/mcp`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: line,
    });

    if (res.status === 202 || res.status === 204) {
      return;
    }

    const contentType = res.headers.get("content-type") || "";
    const text = await res.text();

    if (!res.ok) {
      if (!isNotification && parsed?.id !== undefined) {
        let message = `HTTP ${res.status}`;
        try {
          const errBody = JSON.parse(text);
          message = errBody?.error?.message || message;
        } catch {
          if (text) message = text.slice(0, 300);
        }
        process.stdout.write(
          `${JSON.stringify({
            jsonrpc: "2.0",
            id: parsed.id,
            error: { code: -32000, message },
          })}\n`,
        );
      }
      return;
    }

    if (contentType.includes("text/event-stream")) {
      for (const frame of extractSseJsonFrames(text)) {
        process.stdout.write(`${frame}\n`);
      }
      return;
    }

    if (text.trim()) {
      process.stdout.write(`${text.trim()}\n`);
    }
  } catch (error) {
    if (!isNotification && parsed?.id !== undefined) {
      process.stdout.write(
        `${JSON.stringify({
          jsonrpc: "2.0",
          id: parsed.id,
          error: {
            code: -32603,
            message:
              error instanceof Error ? error.message : "Network error contacting LumiYing MCP",
          },
        })}\n`,
      );
    }
  }
}

async function runStdioBridge() {
  requireApiKey();
  const rl = createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    await forwardJsonRpcLine(trimmed);
  }
}

const [, , command, arg] = process.argv;

if (command === "upload") {
  await uploadLocalFile(arg);
} else if (command === "--help" || command === "-h") {
  process.stdout.write(
    [
      "LumiYing MCP stdio bridge & local media uploader",
      "",
      "Usage:",
      "  LUMIYING_API_KEY=lm_live_... lumiying-mcp              Start stdio MCP bridge",
      "  LUMIYING_API_KEY=lm_live_... lumiying-mcp upload FILE  Upload local file to cdn.lumiying.com",
      "",
      "Docs: https://lumiying.com/mcp",
    ].join("\n") + "\n",
  );
} else {
  await runStdioBridge();
}
