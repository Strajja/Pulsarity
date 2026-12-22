import crypto from 'node:crypto';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { createDefaultRateLimiter, type RateLimiter } from './rateLimiter';

export const DEFAULT_MAX_PAYLOAD_BYTES = 100 * 1024; // 100 KB
export const DEFAULT_REQUEST_TIMEOUT_MS = 60_000;
export const DEFAULT_MODEL = 'gemini-3.1-flash-lite';

export const ALLOWED_GEMINI_MODELS = new Set<string>([
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-helium',
]);

export const ALLOWED_MODES = new Set<string>([
  'element',
  'direct-edit',
  'place',
  'compose',
  'review',
]);

const ALLOWED_IMAGE_MIME_TYPES = new Set<string>([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const FORBIDDEN_SECRET_FIELDS = new Set<string>([
  'apikey',
  'api_key',
  'token',
  'githubtoken',
  'github_token',
  'authorization',
  'secret',
]);

export interface GenerateRequestPayload {
  prompt: string;
  systemInstruction?: string;
  model: string;
  mode?: string;
  context?: string | Record<string, unknown>;
  tokens?: Record<string, unknown>;
  jsonMode?: boolean;
  attachments: Array<
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'text'; text: string }
  >;
}

export interface UpstreamAiClient {
  generate(params: {
    model: string;
    input: string | Array<Record<string, unknown>>;
    systemInstruction?: string;
    jsonMode?: boolean;
    timeoutMs: number;
    signal: AbortSignal;
  }): Promise<string>;
}

export interface ApiAppOptions {
  getApiKey?: () => string | undefined;
  defaultModel?: string;
  rateLimiter?: RateLimiter;
  maxPayloadBytes?: number;
  requestTimeoutMs?: number;
  trustProxy?: boolean;
  aiClientFactory?: (apiKey: string) => UpstreamAiClient;
  logger?: (entry: Record<string, unknown>) => void;
}

class RequestTimeoutError extends Error {
  constructor(message = 'Upstream AI request timed out.') {
    super(message);
    this.name = 'RequestTimeoutError';
  }
}

export function resolveDefaultModel(raw?: string): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (ALLOWED_GEMINI_MODELS.has(trimmed)) return trimmed;
  }
  return DEFAULT_MODEL;
}

export function resolveServerApiKey(raw?: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'MY_GEMINI_API_KEY') return null;
  return trimmed;
}

function extractUpstreamStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as {
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
    response?: { status?: unknown };
  };
  for (const candidate of [e.status, e.statusCode, e.response?.status, e.code]) {
    if (typeof candidate === 'number' && candidate >= 400 && candidate < 600) {
      return candidate;
    }
  }
  return undefined;
}

function extractRetryAfterSeconds(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as {
    retryAfterSeconds?: unknown;
    headers?: { get?: (name: string) => string | null } | Record<string, unknown>;
    response?: { headers?: { get?: (name: string) => string | null } | Record<string, unknown> };
  };
  if (typeof e.retryAfterSeconds === 'number' && Number.isFinite(e.retryAfterSeconds) && e.retryAfterSeconds > 0) {
    return Math.min(86_400, Math.max(1, Math.ceil(e.retryAfterSeconds)));
  }
  const sources = [e.headers, e.response?.headers];
  for (const h of sources) {
    if (!h || typeof h !== 'object') continue;
    let raw: unknown;
    if ('get' in h && typeof h.get === 'function') {
      raw = h.get('retry-after');
    } else {
      const rec = h as Record<string, unknown>;
      raw = rec['retry-after'] ?? rec['Retry-After'];
    }
    if (typeof raw === 'string' || typeof raw === 'number') {
      const num = Number(String(raw).trim());
      if (Number.isFinite(num) && num > 0) {
        return Math.min(86_400, Math.max(1, Math.ceil(num)));
      }
      const dateMs = Date.parse(String(raw));
      if (Number.isFinite(dateMs)) {
        const diffSec = Math.ceil((dateMs - Date.now()) / 1000);
        if (diffSec > 0) return Math.min(86_400, diffSec);
      }
    }
  }
  return undefined;
}

function defaultAiClientFactory(apiKey: string): UpstreamAiClient {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      // Disable silent client-level retries so 429/404/503 fail fast instead of stalling until timeout.
      retryOptions: { attempts: 1, httpStatusCodes: [] },
    },
  });

  return {
    async generate({ model, input, systemInstruction, jsonMode, timeoutMs, signal }) {
      const payload: Record<string, unknown> = {
        model,
        input,
        store: false,
      };
      if (systemInstruction && systemInstruction.trim()) {
        payload.system_instruction = systemInstruction;
      }
      if (jsonMode) {
        payload.response_format = {
          type: 'text',
          mime_type: 'application/json',
        };
      }

      const abortPromise = new Promise<never>((_resolve, reject) => {
        if (signal.aborted) {
          reject(new RequestTimeoutError());
          return;
        }
        signal.addEventListener('abort', () => reject(new RequestTimeoutError()), { once: true });
      });

      // Explicitly disable per-request retries on Interactions ClientSDK too.
      const callPromise = ai.interactions.create(
        payload as Parameters<typeof ai.interactions.create>[0],
        {
          retries: { strategy: 'none' },
          retry_codes: [],
          timeout_ms: timeoutMs,
          fetchOptions: { signal },
        }
      ) as Promise<{ output_text?: string }>;

      const interaction = await Promise.race([callPromise, abortPromise]);
      return typeof interaction?.output_text === 'string' ? interaction.output_text : '';
    },
  };
}

function defaultLogger(entry: Record<string, unknown>): void {
  console.log(JSON.stringify(entry));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function byteLength(str: string): number {
  return Buffer.byteLength(str, 'utf8');
}

export function validateGenerateBody(
  body: unknown,
  maxPayloadBytes: number,
  defaultModel: string = DEFAULT_MODEL
): { ok: true; data: GenerateRequestPayload } | { ok: false; status: number; code: string; error: string } {
  if (!isPlainObject(body)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_BODY',
      error: 'Request body must be a JSON object.',
    };
  }

  for (const key of Object.keys(body)) {
    if (FORBIDDEN_SECRET_FIELDS.has(key.toLowerCase())) {
      return {
        ok: false,
        status: 400,
        code: 'FORBIDDEN_FIELD',
        error: 'Client credentials must not be sent to this endpoint.',
      };
    }
  }

  const { prompt, systemInstruction, model, mode, context, tokens, jsonMode, attachments } = body;

  if (typeof prompt !== 'string' || !prompt.trim()) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_PROMPT',
      error: 'A non-empty string "prompt" field is required.',
    };
  }

  let resolvedModel = resolveDefaultModel(defaultModel);
  if (model !== undefined) {
    if (typeof model !== 'string' || !ALLOWED_GEMINI_MODELS.has(model)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_MODEL',
        error: 'Requested model is not in the server allowlist.',
      };
    }
    resolvedModel = model;
  }

  let resolvedMode: string | undefined;
  if (mode !== undefined) {
    if (typeof mode !== 'string' || !ALLOWED_MODES.has(mode)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_MODE',
        error: 'Unsupported generation mode.',
      };
    }
    resolvedMode = mode;
  }

  let resolvedSystem: string | undefined;
  if (systemInstruction !== undefined) {
    if (typeof systemInstruction !== 'string') {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_SYSTEM_INSTRUCTION',
        error: '"systemInstruction" must be a string.',
      };
    }
    if (byteLength(systemInstruction) > 24_000) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: 'systemInstruction exceeds the allowed size limit.',
      };
    }
    resolvedSystem = systemInstruction.trim() || undefined;
  }

  let resolvedContext: string | Record<string, unknown> | undefined;
  let contextBytes = 0;
  if (context !== undefined) {
    if (typeof context === 'string') {
      contextBytes = byteLength(context);
      resolvedContext = context;
    } else if (isPlainObject(context)) {
      contextBytes = byteLength(JSON.stringify(context));
      resolvedContext = context;
    } else {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_CONTEXT',
        error: '"context" must be a string or object.',
      };
    }
    if (contextBytes > 50_000) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: 'context exceeds the allowed size limit.',
      };
    }
  }

  let resolvedTokens: Record<string, unknown> | undefined;
  let tokenBytes = 0;
  if (tokens !== undefined) {
    if (!isPlainObject(tokens)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_TOKENS',
        error: '"tokens" must be a JSON object.',
      };
    }
    for (const [k, v] of Object.entries(tokens)) {
      if (k.length > 64 || (typeof v !== 'string' && typeof v !== 'number' && typeof v !== 'boolean')) {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_TOKENS',
          error: '"tokens" values must be primitive design token entries.',
        };
      }
    }
    tokenBytes = byteLength(JSON.stringify(tokens));
    if (tokenBytes > 8_000) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: 'tokens object exceeds the allowed size limit.',
      };
    }
    resolvedTokens = tokens;
  }

  if (jsonMode !== undefined && typeof jsonMode !== 'boolean') {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_JSON_MODE',
      error: '"jsonMode" must be a boolean.',
    };
  }

  const normalizedAttachments: GenerateRequestPayload['attachments'] = [];
  let attachmentBytes = 0;
  if (attachments !== undefined) {
    if (!Array.isArray(attachments)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_ATTACHMENTS',
        error: '"attachments" must be an array.',
      };
    }
    if (attachments.length > 4) {
      return {
        ok: false,
        status: 400,
        code: 'TOO_MANY_ATTACHMENTS',
        error: 'A maximum of 4 attachments is allowed per request.',
      };
    }
    for (const att of attachments) {
      if (!isPlainObject(att)) {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_ATTACHMENTS',
          error: 'Each attachment must be an object.',
        };
      }
      if (
        typeof att.mimeType === 'string' &&
        ALLOWED_IMAGE_MIME_TYPES.has(att.mimeType) &&
        typeof att.base64 === 'string' &&
        att.base64.length > 0
      ) {
        attachmentBytes += byteLength(att.base64);
        normalizedAttachments.push({
          type: 'image',
          mime_type: att.mimeType,
          data: att.base64,
        });
      } else if (typeof att.textContent === 'string' && typeof att.name === 'string') {
        const textBlock = `[Attached file: ${att.name.slice(0, 120)}]\n${att.textContent}`;
        attachmentBytes += byteLength(textBlock);
        normalizedAttachments.push({ type: 'text', text: textBlock });
      } else {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_ATTACHMENTS',
          error: 'Attachment format is not supported.',
        };
      }
    }
  }

  const totalBytes =
    byteLength(prompt) +
    (resolvedSystem ? byteLength(resolvedSystem) : 0) +
    contextBytes +
    tokenBytes +
    attachmentBytes;

  if (totalBytes > maxPayloadBytes) {
    return {
      ok: false,
      status: 413,
      code: 'PAYLOAD_TOO_LARGE',
      error: `Request payload exceeds the ${Math.round(maxPayloadBytes / 1024)} KB limit.`,
    };
  }

  return {
    ok: true,
    data: {
      prompt: prompt.trim(),
      systemInstruction: resolvedSystem,
      model: resolvedModel,
      mode: resolvedMode,
      context: resolvedContext,
      tokens: resolvedTokens,
      jsonMode,
      attachments: normalizedAttachments,
    },
  };
}

function getClientIp(req: Request): string {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function applyApiSecurityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

export function createApiApp(options: ApiAppOptions = {}): Express {
  const app = express();
  app.disable('x-powered-by');

  const trustProxy =
    options.trustProxy ?? (process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1');
  if (trustProxy) {
    app.set('trust proxy', 1);
  }

  const envMaxBytes = Number(process.env.AI_MAX_PAYLOAD_BYTES || DEFAULT_MAX_PAYLOAD_BYTES);
  const maxPayloadBytes =
    options.maxPayloadBytes ??
    (Number.isFinite(envMaxBytes) && envMaxBytes > 0 ? Math.floor(envMaxBytes) : DEFAULT_MAX_PAYLOAD_BYTES);

  const envTimeoutMs = Number(process.env.AI_REQUEST_TIMEOUT_MS || DEFAULT_REQUEST_TIMEOUT_MS);
  const requestTimeoutMs =
    options.requestTimeoutMs ??
    (Number.isFinite(envTimeoutMs) && envTimeoutMs > 0 ? Math.floor(envTimeoutMs) : DEFAULT_REQUEST_TIMEOUT_MS);

  const getApiKey = options.getApiKey ?? (() => process.env.GEMINI_API_KEY);
  const defaultModel = resolveDefaultModel(options.defaultModel ?? process.env.GEMINI_DEFAULT_MODEL);
  const rateLimiter = options.rateLimiter ?? createDefaultRateLimiter(process.env);
  const aiClientFactory = options.aiClientFactory ?? defaultAiClientFactory;
  const logger = options.logger ?? defaultLogger;

  app.use('/api', applyApiSecurityHeaders);

  app.use(
    '/api',
    (req: Request, res: Response, next: NextFunction) => {
      if (req.path === '/ai/generate' && req.method === 'POST') {
        const contentType = req.headers['content-type'] || '';
        if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
          res.status(415).json({
            error: 'Content-Type must be application/json.',
            code: 'UNSUPPORTED_MEDIA_TYPE',
          });
          return;
        }
      }
      next();
    },
    express.json({ limit: maxPayloadBytes })
  );

  // Clean JSON parser / payload size error handling (never leaks stack traces)
  app.use('/api', (err: unknown, req: Request, res: Response, next: NextFunction) => {
    const errObj = err as { type?: string; status?: number };
    if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
      logger({
        ts: new Date().toISOString(),
        level: 'warn',
        route: req.path,
        method: req.method,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
      });
      res.status(413).json({
        error: `Request payload exceeds the ${Math.round(maxPayloadBytes / 1024)} KB limit.`,
        code: 'PAYLOAD_TOO_LARGE',
      });
      return;
    }
    if (errObj?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      res.status(400).json({
        error: 'Invalid JSON request body.',
        code: 'INVALID_JSON',
      });
      return;
    }
    next(err);
  });

  app.all('/api/health', (req: Request, res: Response) => {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      res.status(405).json({ error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' });
      return;
    }
    const aiConfigured = resolveServerApiKey(getApiKey()) !== null;
    res.status(200).json({ status: 'ok', aiConfigured });
  });

  app.all('/api/ai/generate', async (req: Request, res: Response) => {
    const requestId = crypto.randomUUID().slice(0, 8);
    const startedAt = Date.now();

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      res.status(405).json({ error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' });
      return;
    }

    const clientIp = getClientIp(req);
    const limit = await rateLimiter.consume(clientIp);
    res.setHeader('X-RateLimit-Limit-Minute', String(limit.limitMinute));
    res.setHeader('X-RateLimit-Remaining-Minute', String(limit.remainingMinute));

    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      logger({
        ts: new Date().toISOString(),
        level: 'warn',
        requestId,
        route: '/api/ai/generate',
        method: 'POST',
        status: 429,
        code: 'RATE_LIMITED',
        limitReason: limit.limitReason,
        retryAfterSeconds: limit.retryAfterSeconds,
      });
      res.status(429).json({
        error: 'Rate limit exceeded. Please try again later.',
        code: 'RATE_LIMITED',
        retryAfterSeconds: limit.retryAfterSeconds,
      });
      return;
    }

    const apiKey = resolveServerApiKey(getApiKey());
    if (!apiKey) {
      logger({
        ts: new Date().toISOString(),
        level: 'warn',
        requestId,
        route: '/api/ai/generate',
        method: 'POST',
        status: 503,
        code: 'AI_NOT_CONFIGURED',
      });
      res.status(503).json({
        error: 'AI service is not configured on the server. Set GEMINI_API_KEY in the server environment.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const validation = validateGenerateBody(req.body, maxPayloadBytes, defaultModel);
    if (!validation.ok) {
      logger({
        ts: new Date().toISOString(),
        level: 'warn',
        requestId,
        route: '/api/ai/generate',
        method: 'POST',
        status: validation.status,
        code: validation.code,
      });
      res.status(validation.status).json({
        error: validation.error,
        code: validation.code,
      });
      return;
    }

    const { prompt, systemInstruction, model, mode, context, tokens, jsonMode, attachments } = validation.data;

    const textParts: string[] = [];
    if (mode) textParts.push(`[Mode: ${mode}]`);
    if (tokens) textParts.push(`[Design Tokens]\n${JSON.stringify(tokens)}`);
    if (context !== undefined) {
      textParts.push(`[Context]\n${typeof context === 'string' ? context : JSON.stringify(context)}`);
    }
    textParts.push(prompt);
    const composedPrompt = textParts.join('\n\n');

    const input: string | Array<Record<string, unknown>> =
      attachments.length > 0
        ? [...attachments, { type: 'text', text: composedPrompt }]
        : composedPrompt;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), requestTimeoutMs);

    try {
      const client = aiClientFactory(apiKey);
      const text = await client.generate({
        model,
        input,
        systemInstruction,
        jsonMode,
        timeoutMs: requestTimeoutMs,
        signal: controller.signal,
      });

      logger({
        ts: new Date().toISOString(),
        level: 'info',
        requestId,
        route: '/api/ai/generate',
        method: 'POST',
        status: 200,
        mappedModel: model,
        durationMs: Date.now() - startedAt,
      });

      res.status(200).json({ ok: true, model, text });
    } catch (err: unknown) {
      const isTimeout = err instanceof RequestTimeoutError || (err as { name?: string })?.name === 'AbortError';
      const upstreamStatus = extractUpstreamStatus(err);
      const retryAfterSeconds = extractRetryAfterSeconds(err);

      let status = 502;
      let errorCode = 'UPSTREAM_ERROR';
      let clientMessage = 'AI generation failed due to an upstream service error. Please try again.';

      if (isTimeout) {
        status = 504;
        errorCode = 'UPSTREAM_TIMEOUT';
        clientMessage = 'AI generation request timed out. Try switching to Gemini Flash Fast or retry shortly.';
      } else if (upstreamStatus === 429) {
        status = 429;
        errorCode = 'UPSTREAM_QUOTA_EXCEEDED';
        clientMessage = `Quota exceeded for "${model}". Switch to Gemini Flash Fast (gemini-3.1-flash-lite) or Pulsar Lite Coder (gemini-3.5-flash-lite), or retry later.`;
        if (retryAfterSeconds) {
          res.setHeader('Retry-After', String(retryAfterSeconds));
        }
      } else if (upstreamStatus === 503) {
        status = 503;
        errorCode = 'UPSTREAM_OVERLOADED';
        clientMessage = `Model "${model}" is temporarily overloaded (high demand). Switch to Gemini Flash Fast (gemini-3.1-flash-lite) or try again shortly.`;
      } else if (upstreamStatus === 404) {
        status = 502;
        errorCode = 'UPSTREAM_MODEL_UNAVAILABLE';
        clientMessage = `Model "${model}" is unavailable for this API key. Switch to Gemini Flash Fast (gemini-3.1-flash-lite) or Gemini Pro Balanced (gemini-3.5-flash-lite).`;
      } else if (upstreamStatus && upstreamStatus >= 400 && upstreamStatus < 500) {
        status = upstreamStatus;
        errorCode = 'UPSTREAM_ERROR';
        clientMessage = 'The AI provider rejected this request. Check your prompt and selected model.';
      }

      logger({
        ts: new Date().toISOString(),
        level: 'error',
        requestId,
        route: '/api/ai/generate',
        method: 'POST',
        status,
        upstreamStatus: upstreamStatus ?? (isTimeout ? 504 : undefined),
        errorCode,
        mappedModel: model,
        durationMs: Date.now() - startedAt,
      });

      const responseBody: Record<string, unknown> = {
        error: clientMessage,
        code: errorCode,
      };
      if (retryAfterSeconds && status === 429) {
        responseBody.retryAfterSeconds = retryAfterSeconds;
      }
      res.status(status).json(responseBody);
    } finally {
      clearTimeout(timer);
    }
  });

  // Catch-all sanitizer for unknown /api routes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.', code: 'NOT_FOUND' });
  });

  return app;
}
