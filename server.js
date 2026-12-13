import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const staticDir = path.join(__dirname, 'teachmate');
const MODEL = 'gemini-4-hydrogen';

app.use(express.json({ limit: '1mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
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

app.get('/api/ai/status', (_req, res) => {
  res.json({
    ok: Boolean(process.env.GEMINI_API_KEY),
    model: MODEL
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

  try {
    const stream = await ai.models.generateContentStream({
      model: MODEL,
      contents,
      config: systemInstruction ? { systemInstruction } : undefined
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    for await (const chunk of stream) {
      if (closed) break;
      const text = chunk && chunk.text;
      if (text) {
        res.write('data: ' + JSON.stringify({ text }) + '\n\n');
      }
    }

    if (!closed) {
      res.write('data: [DONE]\n\n');
      res.end();
    }
  } catch (err) {
    const status = Number(err && (err.status || err.code)) || 500;
    const msg = (err && err.message) || 'Failed to generate content.';
    if (!res.headersSent) {
      return res.status(status >= 400 && status < 600 ? status : 500).json({ error: msg });
    }
    if (!closed) {
      res.write('data: ' + JSON.stringify({ error: msg }) + '\n\n');
      res.end();
    }
  }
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
