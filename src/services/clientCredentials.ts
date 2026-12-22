import type { AIModelConfig } from '../types/pulsarity';

/**
 * Single client-side adapter isolating user-supplied BYOK AI keys and GitHub PATs.
 * Credentials passed here are strictly sent directly to their explicit external provider
 * endpoints and MUST NEVER be forwarded to `/api/ai/generate`, logged, or included in exports.
 */

export interface ByokCompletionRequest {
  model: AIModelConfig;
  prompt: string;
  systemInstruction: string;
}

export function isAllowedByokEndpoint(baseUrl: string): boolean {
  try {
    const parsed = new URL(baseUrl.trim());
    if (parsed.protocol === 'https:') return true;
    // Allow local Ollama / dev model servers over loopback HTTP only
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function executeByokRequest(req: ByokCompletionRequest): Promise<string> {
  const { baseUrl, apiKey, modelId, provider, name } = req.model;
  if (!baseUrl?.trim() || !apiKey?.trim()) {
    throw new Error(`Custom model "${name}" is missing Base URL or API key.`);
  }
  if (!isAllowedByokEndpoint(baseUrl)) {
    throw new Error(`Custom model "${name}" requires an HTTPS endpoint (or localhost HTTP for local models).`);
  }

  const endpoint =
    baseUrl.trim().replace(/\/$/, '') +
    (provider === 'Anthropic' ? '/v1/messages' : '/chat/completions');

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (provider === 'Anthropic') {
    headers['x-api-key'] = apiKey.trim();
    headers['anthropic-version'] = '2023-06-01';
  } else {
    headers['Authorization'] = `Bearer ${apiKey.trim()}`;
  }

  const body =
    provider === 'Anthropic'
      ? {
          model: modelId,
          max_tokens: 1800,
          system: req.systemInstruction,
          messages: [{ role: 'user', content: req.prompt }],
        }
      : {
          model: modelId,
          messages: [
            { role: 'system', content: req.systemInstruction },
            { role: 'user', content: req.prompt },
          ],
        };

  const res = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!res.ok) {
    throw new Error(`Custom provider returned HTTP ${res.status}.`);
  }
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    content?: Array<{ text?: string }>;
  };
  return provider === 'Anthropic'
    ? json.content?.[0]?.text ?? ''
    : json.choices?.[0]?.message?.content ?? '';
}

export async function fetchGitHubBranches(
  owner: string,
  repo: string,
  token: string
): Promise<string[] | null> {
  const cleanToken = token.trim();
  if (!cleanToken) return null;
  const safeOwner = encodeURIComponent(owner.trim());
  const safeRepo = encodeURIComponent(repo.trim());

  try {
    const res = await fetch(`https://api.github.com/repos/${safeOwner}/${safeRepo}/branches`, {
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        Accept: 'application/vnd.github+json',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ name: string }>;
    if (Array.isArray(data) && data.length > 0) {
      return data.map((b) => b.name).filter((n) => typeof n === 'string');
    }
    return null;
  } catch {
    return null;
  }
}
