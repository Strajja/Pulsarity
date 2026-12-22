# Pulsarity

Visual UI builder with an isolated **Element Studio (Mode 1)**, **Split Builder (Mode 2)** with sandboxed live canvas inspection, and **Pre-Export Engineer (AI #3)** for multi-framework code export.

## Local Startup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and set your server-side Gemini API key:
   ```bash
   cp .env.example .env
   ```
   > Never prefix `GEMINI_API_KEY` with `VITE_` and never commit `.env` files (`.gitignore` already ignores `.env*` except `.env.example`).

3. **Start the dev server (Express API + Vite middleware)**
   ```bash
   npm run dev
   ```
   The app and API listen on `http://localhost:3000` by default.

4. **Check server health**
   ```bash
   curl http://localhost:3000/api/health
   # { "status": "ok", "aiConfigured": true }
   ```

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | *(required for built-in AI)* | Server-side Gemini API key read strictly by `server.ts` / `server/aiHandler.ts`. |
| `PORT` | `3000` | HTTP port for Express server. |
| `NODE_ENV` | `development` | Set to `production` to serve static files from `dist/`. |
| `TRUST_PROXY` | `false` | Enable only behind a trusted reverse proxy so `req.ip` reflects client IPs accurately. |
| `AI_RATE_LIMIT_PER_MINUTE` | `20` | Per-IP sliding-window request limit per minute for `/api/ai/generate`. |
| `AI_RATE_LIMIT_PER_DAY` | `100` | Per-IP sliding-window request limit per day for `/api/ai/generate`. |
| `GEMINI_DEFAULT_MODEL` | `gemini-3.1-flash-lite` | Optional default model override validated against the allowlist (`gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-helium`). |
| `AI_MAX_PAYLOAD_BYTES` | `102400` | Max JSON request size in bytes (100 KB) for `/api/ai/generate`. |
| `AI_REQUEST_TIMEOUT_MS` | `60000` | Timeout in milliseconds for upstream Gemini calls (`AbortController`). |

## API Endpoints

- `GET /api/health` — Returns `{ "status": "ok", "aiConfigured": boolean }`. Never exposes secrets.
- `POST /api/ai/generate` — Requires `Content-Type: application/json`, validates body shape (`prompt`, optional `model`, `mode`, `systemInstruction`, `context`, `tokens`, `jsonMode`, `attachments`), enforces the model allowlist (`gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-helium`; rejects `gemini-2.5-flash`), 100 KB payload limit (`413`), sliding-window IP rate limit (`429` + `Retry-After`), missing key guard (`503`), fast-fail upstream error mapping (`429 UPSTREAM_QUOTA_EXCEEDED`, `503 UPSTREAM_OVERLOADED`, `502 UPSTREAM_MODEL_UNAVAILABLE`), and upstream timeout (`504`). Rejects client credential fields (`apiKey`, `token`, `githubToken`, etc.).

## Client Credentials (BYOK & GitHub)

User-supplied custom AI API keys and GitHub personal access tokens are isolated inside [clientCredentials.ts](src/services/clientCredentials.ts). They execute directly from the browser session against their respective external HTTPS endpoints (or loopback HTTP for local Ollama) and are never sent to `/api/ai/generate`, logged by the server, or included in exported `.zip` bundles.

## Scripts

```bash
npm run lint    # TypeScript check (tsc --noEmit)
npm test        # Unit & integration tests (Node native test runner)
npm run build   # Production frontend bundle (vite build -> dist/)
```

For production preview after building:
```bash
NODE_ENV=production npm start
```
