import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const staticDir = path.join(__dirname, 'teachmate');
const DEFAULT_MODEL = 'gemini-flash-latest';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const MODEL = process.env.GEMINI_MODEL || DEFAULT_MODEL;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

function buildGeminiPayload(messages) {
  const list = Array.isArray(messages) ? messages : [];
  const systemParts = [];
  const turns = [];

  for (const m of list) {
    if (!m || typeof m.content !== 'string') continue;
    const text = m.content.trim();
    if (!text) continue;
    if (m.role === 'system') {
      systemParts.push(text);
    } else {
      const role = m.role === 'assistant' ? 'model' : 'user';
      if (turns.length === 0 && role === 'model') continue;
      turns.push({ role, parts: [{ text }] });
    }
  }

  return {
    systemInstruction: systemParts.join('\n\n'),
    contents: turns
  };
}

function unwrapError(err) {
  const status = Number(err && (err.status || err.code)) || 500;
  let msg = (err && err.message) || 'Failed to generate content.';
  for (let i = 0; i < 3; i++) {
    if (typeof msg !== 'string' || !msg.trim().startsWith('{')) break;
    try {
      const parsed = JSON.parse(msg);
      msg = (parsed && parsed.error && parsed.error.message) || parsed.message || msg;
    } catch {
      break;
    }
  }
  if (status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
    return { status, message: 'API key rejected or missing permissions. Check your API key in Settings > Secrets.' };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
    return { status: 429, message: 'Rate limit reached. Please wait a moment and try again.' };
  }
  if (status === 503 || /UNAVAILABLE|high demand/i.test(msg)) {
    return { status: 503, message: 'The AI model is temporarily busy. Please try again in a few seconds.' };
  }
  return { status: status >= 400 && status < 600 ? status : 500, message: msg };
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

app.get('/api/ai/status', (_req, res) => {
  res.json({
    ok: Boolean(process.env.GEMINI_API_KEY),
    model: MODEL,
    fallback: FALLBACK_MODEL
  });
});

app.post('/api/ai/stream', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'Built-in AI is not configured. Check your API key in Settings > Secrets or use Ollama.'
    });
  }

  const { systemInstruction, contents } = buildGeminiPayload(req.body && req.body.messages);
  if (!contents.length) {
    return res.status(400).json({ error: 'No prompt content provided.' });
  }

  let closed = false;
  res.on('close', () => {
    if (!res.writableEnded) closed = true;
  });

  const config = {
    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
  };
  if (systemInstruction) config.systemInstruction = systemInstruction;

  const requestedModel = (req.body && req.body.model) || MODEL;
  const candidateModels = requestedModel !== FALLBACK_MODEL
    ? [requestedModel, FALLBACK_MODEL]
    : [FALLBACK_MODEL];

  let lastErr = null;

  for (const currentModel of candidateModels) {
    if (closed) return;
    let emitted = false;
    let modelQuotaExhausted = false;
    const maxAttempts = currentModel === requestedModel ? 2 : 2;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (closed) return;

      try {
        const stream = await ai.models.generateContentStream({
          model: currentModel,
          contents,
          config
        });

        for await (const chunk of stream) {
          if (closed) break;
          const text = chunk && chunk.text;
          if (text) {
            if (!res.headersSent) {
              res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
              res.setHeader('Cache-Control', 'no-cache, no-transform');
              res.setHeader('Connection', 'keep-alive');
              res.flushHeaders?.();
            }
            emitted = true;
            res.write('data: ' + JSON.stringify({ text }) + '\n\n');
          }
        }

        if (closed) return;
        if (emitted) {
          res.write('data: [DONE]\n\n');
          res.end();
          return;
        }

        lastErr = { status: 502, message: 'The AI returned an empty response. Please try again.' };
        if (attempt < maxAttempts - 1) {
          await wait(600 * (attempt + 1));
          continue;
        }
      } catch (err) {
        const info = unwrapError(err);
        lastErr = info;
        if (emitted) {
          if (!closed) {
            res.write('data: ' + JSON.stringify({ error: info.message }) + '\n\n');
            res.end();
          }
          return;
        }

        // If quota limit (429) or model not found (404), fall back immediately to candidate fallback
        if (info.status === 429 || info.status === 404) {
          modelQuotaExhausted = true;
          break;
        }

        const retryable = info.status === 503;
        if (retryable && attempt < maxAttempts - 1 && !closed) {
          await wait(1000 * (attempt + 1));
          continue;
        }
        break;
      }
    }

    if (emitted) return;
    if (modelQuotaExhausted && currentModel !== FALLBACK_MODEL) {
      console.warn(`[AI] Model ${currentModel} reached quota or was unavailable (${lastErr?.message}). Falling back to ${FALLBACK_MODEL}.`);
      continue;
    }
    if (lastErr && !modelQuotaExhausted) break;
  }

  if (!res.headersSent && !closed) {
    const info = lastErr || { status: 502, message: 'The AI returned an empty response. Please try again.' };
    return res.status(info.status).json({ error: info.message });
  }
});

app.get('/vendor/jspdf.umd.min.js', (_req, res) => {
  res.sendFile(path.join(__dirname, 'node_modules/jspdf/dist/jspdf.umd.min.js'));
});

app.get('/vendor/jspdf.plugin.autotable.min.js', (_req, res) => {
  res.sendFile(path.join(__dirname, 'node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.min.js'));
});

app.use(express.static(staticDir));

app.use((req, res) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return res.sendFile(path.join(staticDir, 'index.html'));
  }
  return res.status(404).end();
});

app.listen(PORT, HOST, () => {
  console.log(`TeachMate listening on http://${HOST}:${PORT}`);
});
