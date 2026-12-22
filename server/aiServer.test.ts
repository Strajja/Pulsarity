import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import {
  ALLOWED_GEMINI_MODELS,
  createApiApp,
  DEFAULT_MODEL,
  resolveDefaultModel,
  type ApiAppOptions,
} from './aiHandler';
import { InMemorySlidingWindowRateLimiter } from './rateLimiter';
import { BUILT_IN_AI_MODELS } from '../src/data/catalog';
import { isAllowedByokEndpoint } from '../src/services/clientCredentials';
import { buildExportFiles } from '../src/services/exportService';
import type { Project } from '../src/types/pulsarity';

async function withServer(
  options: ApiAppOptions,
  fn: (baseUrl: string, logs: Array<Record<string, unknown>>) => Promise<void>
): Promise<void> {
  const logs: Array<Record<string, unknown>> = [];
  const app = createApiApp({
    logger: (entry) => logs.push(entry),
    ...options,
  });
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`, logs);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

test('/api/health reports status ok, aiConfigured flag, security headers, and enforces GET', async () => {
  await withServer({ getApiKey: () => undefined }, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await res.json(), { status: 'ok', aiConfigured: false });

    const postRes = await fetch(`${baseUrl}/api/health`, { method: 'POST' });
    assert.equal(postRes.status, 405);
    assert.equal(postRes.headers.get('allow'), 'GET');
  });

  await withServer({ getApiKey: () => 'fake-test-secret-never-return' }, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.equal(body.includes('fake-test-secret-never-return'), false);
    assert.deepEqual(JSON.parse(body), { status: 'ok', aiConfigured: true });
  });
});

test('/api/ai/generate returns clean 503 when GEMINI_API_KEY is missing or placeholder', async () => {
  await withServer({ getApiKey: () => 'MY_GEMINI_API_KEY' }, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Create a card' }),
    });
    assert.equal(res.status, 503);
    const json = (await res.json()) as { code?: string; error?: string; stack?: string };
    assert.equal(json.code, 'AI_NOT_CONFIGURED');
    assert.equal('stack' in json, false);
  });
});

test('/api/ai/generate enforces method, Content-Type, JSON validity, model allowlist, and secret rejection', async () => {
  await withServer(
    {
      getApiKey: () => 'valid-test-key',
      aiClientFactory: () => ({ generate: async () => '<div>ok</div>' }),
    },
    async (baseUrl, logs) => {
      // Wrong method
      const getRes = await fetch(`${baseUrl}/api/ai/generate`, { method: 'GET' });
      assert.equal(getRes.status, 405);
      assert.equal(getRes.headers.get('allow'), 'POST');

      // Wrong Content-Type
      const ctRes = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: 'hello',
      });
      assert.equal(ctRes.status, 415);

      // Malformed JSON
      const badJsonRes = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{not-valid-json',
      });
      assert.equal(badJsonRes.status, 400);
      const badJsonBody = (await badJsonRes.json()) as { code?: string; stack?: string };
      assert.equal(badJsonBody.code, 'INVALID_JSON');
      assert.equal('stack' in badJsonBody, false);

      // Disallowed model (including retired gemini-2.5-flash)
      const badModelRes = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'hi', model: 'gpt-99-unlisted' }),
      });
      assert.equal(badModelRes.status, 400);
      assert.equal(((await badModelRes.json()) as { code?: string }).code, 'INVALID_MODEL');

      const retiredModelRes = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'hi', model: 'gemini-2.5-flash' }),
      });
      assert.equal(retiredModelRes.status, 400);
      assert.equal(((await retiredModelRes.json()) as { code?: string }).code, 'INVALID_MODEL');

      // Unsupported mode
      const badModeRes = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'hi', mode: 'shell-exec' }),
      });
      assert.equal(badModeRes.status, 400);
      assert.equal(((await badModeRes.json()) as { code?: string }).code, 'INVALID_MODE');

      // Client secret fields rejected
      const secretRes = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'hi', apiKey: 'sk-should-not-pass' }),
      });
      assert.equal(secretRes.status, 400);
      assert.equal(((await secretRes.json()) as { code?: string }).code, 'FORBIDDEN_FIELD');

      // Ensure logs never record API keys or prompt content
      const serializedLogs = JSON.stringify(logs);
      assert.equal(serializedLogs.includes('valid-test-key'), false);
      assert.equal(serializedLogs.includes('sk-should-not-pass'), false);
    }
  );
});

test('/api/ai/generate enforces 100 KB payload limit returning 413', async () => {
  await withServer(
    {
      getApiKey: () => 'valid-test-key',
      maxPayloadBytes: 100 * 1024,
      aiClientFactory: () => ({ generate: async () => '<div>ok</div>' }),
    },
    async (baseUrl) => {
      const oversizedPrompt = 'x'.repeat(105 * 1024);
      const res = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: oversizedPrompt }),
      });
      assert.equal(res.status, 413);
      assert.equal(((await res.json()) as { code?: string }).code, 'PAYLOAD_TOO_LARGE');
    }
  );
});

test('/api/ai/generate applies sliding-window rate limiting and returns 429 with Retry-After', async () => {
  const limiter = new InMemorySlidingWindowRateLimiter({ maxPerMinute: 2, maxPerDay: 5 });
  await withServer(
    {
      getApiKey: () => 'valid-test-key',
      rateLimiter: limiter,
      aiClientFactory: () => ({ generate: async () => '<p>generated</p>' }),
    },
    async (baseUrl) => {
      const body = JSON.stringify({
        prompt: 'Update button copy',
        mode: 'direct-edit',
        context: '<button data-node-id="b1">Old</button>',
        tokens: { primary: '#3F876A', radiusBase: 6 },
        model: 'gemini-3.1-flash-lite',
      });
      const headers = { 'Content-Type': 'application/json' };

      const r1 = await fetch(`${baseUrl}/api/ai/generate`, { method: 'POST', headers, body });
      assert.equal(r1.status, 200);
      assert.deepEqual(await r1.json(), { ok: true, model: 'gemini-3.1-flash-lite', text: '<p>generated</p>' });

      const r2 = await fetch(`${baseUrl}/api/ai/generate`, { method: 'POST', headers, body });
      assert.equal(r2.status, 200);

      const r3 = await fetch(`${baseUrl}/api/ai/generate`, { method: 'POST', headers, body });
      assert.equal(r3.status, 429);
      const retryAfter = Number(r3.headers.get('retry-after'));
      assert.ok(Number.isFinite(retryAfter) && retryAfter >= 1);
      assert.equal(((await r3.json()) as { code?: string }).code, 'RATE_LIMITED');
    }
  );
});

test('InMemorySlidingWindowRateLimiter enforces per-day quota independently', async () => {
  const limiter = new InMemorySlidingWindowRateLimiter({
    maxPerMinute: 2,
    maxPerDay: 3,
    minuteWindowMs: 60_000,
    dayWindowMs: 86_400_000,
  });
  assert.equal((await limiter.consume('1.2.3.4', 0)).allowed, true);
  assert.equal((await limiter.consume('1.2.3.4', 1_000)).allowed, true);
  assert.equal((await limiter.consume('1.2.3.4', 2_000)).allowed, false);
  // Advance past minute window -> allowed once more (3rd of the day)
  assert.equal((await limiter.consume('1.2.3.4', 70_000)).allowed, true);
  // 4th in same day -> blocked by daily limit
  const dayBlocked = await limiter.consume('1.2.3.4', 140_000);
  assert.equal(dayBlocked.allowed, false);
  assert.equal(dayBlocked.limitReason, 'day');
  assert.ok(dayBlocked.retryAfterSeconds > 60);
});

test('/api/ai/generate handles upstream timeout (504) and sanitizes upstream errors (502)', async () => {
  await withServer(
    {
      getApiKey: () => 'valid-test-key',
      requestTimeoutMs: 40,
      aiClientFactory: () => ({
        generate: ({ signal }) =>
          new Promise((_resolve, reject) => {
            const t = setTimeout(() => reject(new Error('should have aborted')), 2_000);
            signal.addEventListener('abort', () => {
              clearTimeout(t);
              const err = new Error('aborted');
              err.name = 'AbortError';
              reject(err);
            });
          }),
      }),
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'Slow request' }),
      });
      assert.equal(res.status, 504);
      assert.equal(((await res.json()) as { code?: string }).code, 'UPSTREAM_TIMEOUT');
    }
  );

  await withServer(
    {
      getApiKey: () => 'super-secret-env-key',
      aiClientFactory: () => ({
        generate: async () => {
          throw new Error('Upstream crashed with super-secret-env-key at /internal/path');
        },
      }),
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'Boom' }),
      });
      assert.equal(res.status, 502);
      const bodyText = await res.text();
      assert.equal(bodyText.includes('super-secret-env-key'), false);
      assert.equal(bodyText.includes('/internal/path'), false);
    }
  );
});

test('/api/ai/generate fails fast on upstream 429, 503, and 404 with actionable codes and safe logs', async () => {
  // Upstream 429 -> HTTP 429 UPSTREAM_QUOTA_EXCEEDED + Retry-After forwarded
  await withServer(
    {
      getApiKey: () => 'valid-test-key',
      requestTimeoutMs: 5_000,
      aiClientFactory: () => ({
        generate: async () => {
          const err = new Error('Free tier quota exceeded') as Error & {
            status: number;
            headers: Record<string, string>;
          };
          err.status = 429;
          err.headers = { 'retry-after': '42' };
          throw err;
        },
      }),
    },
    async (baseUrl, logs) => {
      const start = Date.now();
      const res = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'Hello', model: 'gemini-helium' }),
      });
      assert.ok(Date.now() - start < 1_000);
      assert.equal(res.status, 429);
      assert.equal(res.headers.get('retry-after'), '42');
      const json = (await res.json()) as { code?: string; retryAfterSeconds?: number; error?: string };
      assert.equal(json.code, 'UPSTREAM_QUOTA_EXCEEDED');
      assert.equal(json.retryAfterSeconds, 42);
      assert.ok(json.error?.includes('gemini-3.1-flash-lite'));

      const failLog = logs.find((l) => l.errorCode === 'UPSTREAM_QUOTA_EXCEEDED');
      assert.ok(failLog);
      assert.equal(failLog.upstreamStatus, 429);
      assert.equal(failLog.mappedModel, 'gemini-helium');
      assert.equal(typeof failLog.durationMs, 'number');
    }
  );

  // Upstream 503 -> HTTP 503 UPSTREAM_OVERLOADED
  await withServer(
    {
      getApiKey: () => 'valid-test-key',
      requestTimeoutMs: 5_000,
      aiClientFactory: () => ({
        generate: async () => {
          const err = new Error('High demand') as Error & { status: number };
          err.status = 503;
          throw err;
        },
      }),
    },
    async (baseUrl, logs) => {
      const res = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'Hello', model: 'gemini-3.5-flash' }),
      });
      assert.equal(res.status, 503);
      const json = (await res.json()) as { code?: string };
      assert.equal(json.code, 'UPSTREAM_OVERLOADED');
      const failLog = logs.find((l) => l.errorCode === 'UPSTREAM_OVERLOADED');
      assert.equal(failLog?.upstreamStatus, 503);
      assert.equal(failLog?.mappedModel, 'gemini-3.5-flash');
    }
  );

  // Upstream 404 -> HTTP 502 UPSTREAM_MODEL_UNAVAILABLE (sanitized)
  await withServer(
    {
      getApiKey: () => 'secret-404-key',
      requestTimeoutMs: 5_000,
      aiClientFactory: () => ({
        generate: async () => {
          const err = new Error('Model missing with secret-404-key') as Error & { status: number };
          err.status = 404;
          throw err;
        },
      }),
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'Hello', model: 'gemini-3.5-flash-lite' }),
      });
      assert.equal(res.status, 502);
      const bodyText = await res.text();
      assert.equal(bodyText.includes('secret-404-key'), false);
      const json = JSON.parse(bodyText) as { code?: string };
      assert.equal(json.code, 'UPSTREAM_MODEL_UNAVAILABLE');
    }
  );
});

test('model allowlist and built-in UI slot mappings avoid gemini-helium defaults and reject gemini-2.5-flash', () => {
  assert.equal(DEFAULT_MODEL, 'gemini-3.1-flash-lite');
  assert.equal(resolveDefaultModel(undefined), 'gemini-3.1-flash-lite');
  assert.equal(resolveDefaultModel('gemini-2.5-flash'), 'gemini-3.1-flash-lite');
  assert.equal(resolveDefaultModel('gemini-3.5-flash-lite'), 'gemini-3.5-flash-lite');
  assert.equal(ALLOWED_GEMINI_MODELS.has('gemini-2.5-flash'), false);
  assert.equal(ALLOWED_GEMINI_MODELS.has('gemini-helium'), true);

  const byName = new Map(BUILT_IN_AI_MODELS.map((m) => [m.name, m.modelId]));
  assert.equal(byName.get('Gemini Flash Fast'), 'gemini-3.1-flash-lite');
  assert.equal(byName.get('Pulsar Compact'), 'gemini-3.1-flash-lite');
  assert.equal(byName.get('Pulsar Lite Coder'), 'gemini-3.5-flash-lite');
  assert.equal(byName.get('Gemini Pro Balanced'), 'gemini-3.5-flash-lite');
  assert.equal(byName.get('Pulsar UI Designer'), 'gemini-3.5-flash');
  for (const m of BUILT_IN_AI_MODELS) {
    assert.notEqual(m.modelId, 'gemini-helium');
    assert.ok(ALLOWED_GEMINI_MODELS.has(m.modelId));
  }
});

test('client credential isolation: BYOK endpoint guard and export ZIP exclude tokens/keys', () => {
  assert.equal(isAllowedByokEndpoint('https://api.openai.com/v1'), true);
  assert.equal(isAllowedByokEndpoint('http://localhost:11434/v1'), true);
  assert.equal(isAllowedByokEndpoint('http://127.0.0.1:11434/v1'), true);
  assert.equal(isAllowedByokEndpoint('http://evil.example/v1'), false);
  assert.equal(isAllowedByokEndpoint('/api/ai/generate'), false);

  const projectWithToken = {
    id: 'p-sec',
    name: 'Sec Test',
    description: 'desc',
    type: 'Website',
    framework: 'React',
    language: 'TypeScript',
    styling: 'Tailwind CSS',
    tags: [],
    favorite: false,
    autoSave: true,
    autoSaveInterval: 30,
    saveDestination: 'local',
    breakpoints: [375, 768, 1280, 1440],
    activePageId: 'pg1',
    pages: [{ id: 'pg1', name: 'Home', route: '/', html: '<main><h1>Hi</h1></main>', updatedAt: '' }],
    snapshots: [],
    tokens: {
      primary: '#3F876A',
      accent: '#3F876A',
      surface: '#15191C',
      text: '#F4F6F8',
      fontDisplay: '"Plus Jakarta Sans", sans-serif',
      fontBody: '"Plus Jakarta Sans", sans-serif',
      fontMono: '"JetBrains Mono", monospace',
      radiusBase: 6,
      spacingUnit: 4,
    },
    swatches: { recent: [], favorites: [] },
    aiSlots: {
      ai1: { modelId: 'gemini-helium', scope: 'project', includeComments: true },
      ai2: { modelId: 'pulsar-balanced', scope: 'project', includeComments: true },
      ai3: { modelId: 'pulsar-ui-designer', scope: 'project', includeComments: true },
    },
    git: {
      connected: true,
      provider: 'GitHub',
      repoUrl: 'https://github.com/org/repo',
      branch: 'main',
      branches: ['main'],
      token: 'ghp_SUPERSECRETTOKEN12345',
      files: [],
      commits: [],
    },
    createdAt: '',
    updatedAt: '',
  } as Project;

  const files = buildExportFiles(projectWithToken, {
    autoOrganize: true,
    includeComments: true,
    includeImageGuide: false,
    insertImageSlotComments: false,
  });
  const combined = Object.values(files).join('\n');
  assert.equal(combined.includes('ghp_SUPERSECRETTOKEN12345'), false);
});
