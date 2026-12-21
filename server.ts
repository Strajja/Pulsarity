import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Allowed safe Gemini text models (server-side default free-tier safe model: gemini-helium)
const ALLOWED_GEMINI_MODELS = new Set([
  'gemini-helium',
  'gemini-3.5-flash-lite',
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    res.json({ ok: true, geminiConfigured: hasKey });
  });

  app.post('/api/ai/generate', async (req: Request, res: Response) => {
    try {
      const { prompt, systemInstruction, model, jsonMode, attachments } = req.body ?? {};
      if (typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in the server environment. Add it in Settings > Secrets or enable Offline Sandbox mode.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const resolvedModel =
        typeof model === 'string' && ALLOWED_GEMINI_MODELS.has(model)
          ? model
          : 'gemini-helium';

      const inputBlocks: Array<Record<string, unknown>> = [];
      if (Array.isArray(attachments)) {
        for (const att of attachments.slice(0, 4)) {
          if (
            att &&
            typeof att === 'object' &&
            typeof att.mimeType === 'string' &&
            typeof att.base64 === 'string' &&
            att.mimeType.startsWith('image/')
          ) {
            inputBlocks.push({
              type: 'image',
              mime_type: att.mimeType,
              data: att.base64,
            });
          } else if (att && typeof att.textContent === 'string' && typeof att.name === 'string') {
            inputBlocks.push({
              type: 'text',
              text: `[Attached file: ${att.name}]\n${att.textContent.slice(0, 12000)}`,
            });
          }
        }
      }

      const input =
        inputBlocks.length > 0
          ? [...inputBlocks, { type: 'text', text: prompt.slice(0, 30000) }]
          : prompt.slice(0, 30000);

      const payload: Record<string, unknown> = {
        model: resolvedModel,
        input,
        store: false,
      };

      if (typeof systemInstruction === 'string' && systemInstruction.trim()) {
        payload.system_instruction = systemInstruction.slice(0, 12000);
      }

      if (jsonMode) {
        payload.response_format = {
          type: 'text',
          mime_type: 'application/json',
        };
      }

      const interaction = (await ai.interactions.create(
        payload as Parameters<typeof ai.interactions.create>[0]
      )) as { output_text?: string };
      const text = interaction.output_text ?? '';

      res.json({
        ok: true,
        model: resolvedModel,
        text,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' && errorObj.status >= 400 && errorObj.status < 600
        ? errorObj.status
        : 500;
      const message = errorObj?.message || 'Failed to generate response from Gemini API.';
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pulsarity server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Pulsarity server:', err);
  process.exit(1);
});
