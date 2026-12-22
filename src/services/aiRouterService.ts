import type { AIModelConfig, CustomInstruction, Project, StudioElement, ThemeMode } from '../types/pulsarity';

export interface AIRequestAttachment {
  name: string;
  mimeType: string;
  base64?: string;
  textContent?: string;
}

export interface AIRequestOptions {
  model: AIModelConfig;
  prompt: string;
  systemInstruction: string;
  includeComments: boolean;
  customInstructions: CustomInstruction[];
  jsonMode?: boolean;
  attachments?: AIRequestAttachment[];
}

export interface AIResponse {
  text: string;
  modelName: string;
  usedLiveApi: boolean;
}

export function buildMandatoryStackInstruction(
  project: Project,
  elementOverride?: string | null
): string {
  const effectiveStyling = elementOverride || project.styling;
  const parts = [
    `MANDATORY PROJECT STACK (LOCKED):`,
    `- Framework: ${project.framework}`,
    `- Language: ${project.language}`,
    `- Default Styling: ${project.styling}`,
  ];
  if (elementOverride && elementOverride !== project.styling) {
    parts.push(`- Active Element Styling Override: ${effectiveStyling}`);
  }
  if (project.backendHint) {
    parts.push(`- Companion Backend Hint: ${project.backendHint}`);
  }
  parts.push(`Never switch framework, language, or styling away from these locked rules.`);
  return parts.join('\n');
}

export function buildDesignTokensInstruction(
  project: Project,
  theme?: ThemeMode
): string {
  const t = project.tokens;
  const parts = [
    `ACTIVE PROJECT DESIGN TOKENS (USE CONSISTENTLY):`,
    `- Theme: ${theme || 'dark'}`,
    `- Primary Color: ${t.primary}`,
    `- Accent Color: ${t.accent}`,
    `- Surface Color: ${t.surface}`,
    `- Text Color: ${t.text}`,
    `- Font Family (Display): ${t.fontDisplay}`,
    `- Font Family (Body): ${t.fontBody}`,
    `- Font Family (Mono): ${t.fontMono}`,
    `- Border Radius: ${t.radiusBase}px`,
    `- Spacing Unit: ${t.spacingUnit}px`,
    `Prefer these tokens for colors, typography, radius, and spacing rather than inventing unrelated palettes.`,
  ];
  return parts.join('\n');
}

export function assembleSystemPrompt(
  baseStackInstruction: string,
  includeComments: boolean,
  customInstructions: CustomInstruction[],
  extraRules?: string
): string {
  const sections = [baseStackInstruction];
  sections.push(
    includeComments
      ? 'CODE COMMENTS: Include concise, helpful code comments explaining structure and responsive choices.'
      : 'CODE COMMENTS: Omit unnecessary code comments; keep output clean and minimal.'
  );
  if (extraRules) sections.push(extraRules);
  if (customInstructions.length > 0) {
    sections.push(
      'USER CUSTOM INSTRUCTIONS:\n' +
        customInstructions.map((i) => `- [${i.title}]: ${i.content}`).join('\n')
    );
  }
  return sections.join('\n\n');
}

async function callServerGemini(
  options: AIRequestOptions,
  systemInstruction: string
): Promise<AIResponse> {
  const response = await fetch('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: options.prompt,
      systemInstruction,
      model: options.model.modelId,
      jsonMode: options.jsonMode,
      attachments: options.attachments,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    text?: string;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || `AI request failed with status ${response.status}`);
  }

  return {
    text: data.text ?? '',
    modelName: options.model.name,
    usedLiveApi: true,
  };
}

async function callCustomOpenAICompatible(
  options: AIRequestOptions,
  systemInstruction: string
): Promise<AIResponse> {
  const { baseUrl, apiKey, modelId, provider } = options.model;
  if (!baseUrl || !apiKey) {
    throw new Error(`Custom model "${options.model.name}" is missing Base URL or API key.`);
  }

  const endpoint = baseUrl.replace(/\/$/, '') + (provider === 'Anthropic' ? '/v1/messages' : '/chat/completions');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (provider === 'Anthropic') {
    headers['x-api-key'] = apiKey;
    headers['anthropic-version'] = '2023-06-01';
  } else {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const body =
    provider === 'Anthropic'
      ? {
          model: modelId,
          max_tokens: 1800,
          system: systemInstruction,
          messages: [{ role: 'user', content: options.prompt }],
        }
      : {
          model: modelId,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: options.prompt },
          ],
        };

  const res = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Provider returned ${res.status}: ${errText.slice(0, 180) || 'Request failed'}`);
  }
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    content?: Array<{ text?: string }>;
  };
  const text =
    provider === 'Anthropic'
      ? json.content?.[0]?.text ?? ''
      : json.choices?.[0]?.message?.content ?? '';

  return { text, modelName: options.model.name, usedLiveApi: true };
}

export const aiRouterService = {
  async run(options: AIRequestOptions): Promise<AIResponse> {
    const fullSystem = assembleSystemPrompt(
      options.systemInstruction,
      options.includeComments,
      options.customInstructions
    );

    if (options.model.isBuiltIn) {
      return callServerGemini(options, fullSystem);
    }
    return callCustomOpenAICompatible(options, fullSystem);
  },

  async testConnection(model: AIModelConfig): Promise<{ ok: boolean; message: string }> {
    if (model.isBuiltIn) {
      try {
        const res = await fetch('/api/health');
        const data = (await res.json()) as { geminiConfigured?: boolean };
        return data.geminiConfigured
          ? { ok: true, message: 'Server-side Gemini API is ready.' }
          : { ok: false, message: 'Server GEMINI_API_KEY is not configured in Settings > Secrets.' };
      } catch {
        return { ok: false, message: 'Could not reach local API server.' };
      }
    }
    if (!model.baseUrl?.trim()) {
      return { ok: false, message: 'Base URL is required for custom providers.' };
    }
    if (!model.apiKey?.trim()) {
      return { ok: false, message: 'API key is required for custom providers.' };
    }
    return {
      ok: true,
      message: `Configuration saved for ${model.provider} (${model.modelId}). Live calls execute directly from your browser session.`,
    };
  },

  /**
   * Parse AI #1 response JSON safely to patch a StudioElement.
   */
  parseElementPatch(raw: string, current: StudioElement): Partial<StudioElement> | null {
    const trimmed = raw.trim();
    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    try {
      const parsed = JSON.parse(jsonMatch[0]) as {
        name?: string;
        text?: string;
        subtext?: string;
        backgroundColor?: string;
        textColor?: string;
        borderColor?: string;
        radius?: number;
        paddingX?: number;
        paddingY?: number;
        fontSize?: number;
        fontWeight?: number;
        customHtml?: string;
      };
      const nextStyles = { ...current.styles };
      if (parsed.backgroundColor) nextStyles.backgroundColor = parsed.backgroundColor;
      if (parsed.textColor) nextStyles.textColor = parsed.textColor;
      if (parsed.borderColor) nextStyles.borderColor = parsed.borderColor;
      if (typeof parsed.radius === 'number') {
        nextStyles.radiusTopLeft = parsed.radius;
        nextStyles.radiusTopRight = parsed.radius;
        nextStyles.radiusBottomLeft = parsed.radius;
        nextStyles.radiusBottomRight = parsed.radius;
      }
      if (typeof parsed.paddingX === 'number') {
        nextStyles.paddingLeft = parsed.paddingX;
        nextStyles.paddingRight = parsed.paddingX;
      }
      if (typeof parsed.paddingY === 'number') {
        nextStyles.paddingTop = parsed.paddingY;
        nextStyles.paddingBottom = parsed.paddingY;
      }
      if (typeof parsed.fontSize === 'number') nextStyles.fontSize = parsed.fontSize;
      if (typeof parsed.fontWeight === 'number') nextStyles.fontWeight = parsed.fontWeight;

      return {
        name: parsed.name || current.name,
        styles: nextStyles,
        content: {
          ...current.content,
          text: parsed.text ?? current.content.text,
          subtext: parsed.subtext ?? current.content.subtext,
        },
        customHtmlOverride: parsed.customHtml || current.customHtmlOverride,
      };
    } catch {
      return null;
    }
  },
};
