/* TeachMate — AI layer
   Two providers:
   1) Built-in server-side AI (online)            POST /api/ai/stream
   2) Ollama running on this computer (offline)    POST {url}/api/chat
   Auto mode uses the built-in Cloud AI when available and falls back to Ollama. */
(function () {
  'use strict';

  const TM = window.TM = window.TM || {};

  function fail(message, extra) {
    const e = new Error(message);
    if (extra) Object.assign(e, extra);
    return e;
  }

  const trimSlash = u => String(u || '').trim().replace(/\/+$/, '');

  async function withTimeout(promise, ms) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(fail('Timed out after ' + Math.round(ms / 1000) + 's')), ms);
    });
    try { return await Promise.race([promise, timeout]); }
    finally { clearTimeout(timer); }
  }

  function pickModel(models) {
    const prefs = [/qwen2\.5/i, /llama3\.2/i, /llama3\.1/i, /gemma/i, /mistral/i, /phi/i];
    for (const p of prefs) {
      const hit = models.find(m => p.test(m));
      if (hit) return hit;
    }
    return models[0];
  }

  async function ollamaTags(url, ms) {
    const r = await withTimeout(fetch(trimSlash(url) + '/api/tags'), ms || 2000);
    if (!r.ok) throw fail('Ollama replied HTTP ' + r.status);
    const j = await r.json();
    return (j.models || []).map(m => m.name).filter(Boolean).sort();
  }

  async function resolveOllama(s) {
    const url = trimSlash(s.ollamaUrl || TM.DEFAULTS.ollamaUrl);
    if (s.ollamaModel) return { url, model: s.ollamaModel };
    let models = [];
    try { models = await ollamaTags(url, 1800); } catch (e) { throw fail('Ollama is not reachable at ' + url + '. Is it running?'); }
    if (!models.length) throw fail('Ollama is running but has no models. In a terminal run: ollama pull llama3.2');
    return { url, model: pickModel(models) };
  }

  async function* ollamaStream(s, messages, temperature, signal) {
    const { url, model } = await resolveOllama(s);
    const r = await fetch(url + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({ model, messages, stream: true, options: { temperature } })
    });

    if (!r.ok) {
      let detail = '';
      try { detail = (await r.text()).slice(0, 300); } catch (e) {}
      if (r.status === 404) {
        throw fail('Model "' + model + '" is not installed. Run: ollama pull ' + model);
      }
      throw fail('Ollama error ' + r.status + (detail ? ' — ' + detail : ''));
    }

    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line) continue;
        let j;
        try { j = JSON.parse(line); } catch (e) { continue; }
        if (j.error) throw fail(String(j.error));
        const c = j.message && j.message.content;
        if (c) yield c;
        if (j.done) return;
      }
    }
  }

  async function* cloudStream(messages, signal) {
    let r;
    const s = TM.settings ? TM.settings() : {};
    try {
      r = await fetch('/api/ai/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({ messages, model: s.cloudModel || undefined })
      });
    } catch (e) {
      throw fail('Could not reach the built-in AI service (' + e.message + ').');
    }

    if (!r.ok) {
      let msg = '';
      try {
        const j = await r.json();
        msg = j && j.error ? j.error : '';
      } catch (e) {
        try { msg = (await r.text()).slice(0, 300); } catch (err) {}
      }
      throw fail(msg || ('Cloud AI error (HTTP ' + r.status + ')'));
    }

    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = '';

    while (true) {
      const { done, value } = await reader.read();
      buf += done ? dec.decode() : dec.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        let line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line || line.startsWith(':')) continue;
        if (line.startsWith('data:')) line = line.slice(5).trim();
        if (line === '[DONE]') return;
        let j;
        try { j = JSON.parse(line); } catch (e) { continue; }
        if (j.error) throw fail(String(j.error.message || j.error));
        if (j.text) yield j.text;
      }
      if (done) {
        let line = buf.trim();
        if (line && !line.startsWith(':')) {
          if (line.startsWith('data:')) line = line.slice(5).trim();
          if (line !== '[DONE]') {
            try {
              const j = JSON.parse(line);
              if (j.error) throw fail(String(j.error.message || j.error));
              if (j.text) yield j.text;
            } catch (e) {
              if (e && e.message && !/JSON/.test(e.message)) throw e;
            }
          }
        }
        break;
      }
    }
  }

  function providerOrder(s) {
    if (s.mode === 'ollama') return ['ollama'];
    if (s.mode === 'cloud') return ['cloud'];
    return ['cloud', 'ollama'];
  }

  async function* stream(messages, opts) {
    const s = TM.settings();
    const temperature = opts && typeof opts.temperature === 'number' ? opts.temperature : 0.35;
    const signal = opts && opts.signal;
    const order = providerOrder(s);
    const errors = [];

    for (const p of order) {
      let emitted = false;
      try {
        const gen = p === 'ollama'
          ? ollamaStream(s, messages, temperature, signal)
          : cloudStream(messages, signal);
        for await (const chunk of gen) {
          emitted = true;
          yield chunk;
        }
        if (emitted) return;
        errors.push((p === 'ollama' ? 'Ollama' : 'Cloud AI') + ': returned an empty response');
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        errors.push((p === 'ollama' ? 'Ollama' : 'Cloud AI') + ': ' + (e.message || e));
        if (emitted) throw fail(errors.join(' · '));
      }
    }

    throw fail(errors.join(' · ') || 'No AI provider is available. Check Settings.');
  }

  async function cloudStatus(ms) {
    const r = await withTimeout(fetch('/api/ai/status'), ms || 3000);
    if (!r.ok) throw fail('HTTP ' + r.status);
    return await r.json();
  }

  async function status() {
    const s = TM.settings();
    const out = {
      mode: s.mode,
      ollama: { ok: false, models: [], model: s.ollamaModel, error: '' },
      cloud: { ok: false, model: '', error: '' }
    };

    if (s.mode !== 'ollama') {
      try {
        const c = await cloudStatus(3000);
        out.cloud.ok = !!(c && c.ok);
        out.cloud.model = (c && c.model) || '';
        if (!out.cloud.ok) out.cloud.error = 'API key not set in Settings > Secrets';
      } catch (e) {
        out.cloud.error = e.message;
      }
    }

    if (s.mode !== 'cloud') {
      try {
        const models = await ollamaTags(s.ollamaUrl, 1500);
        out.ollama.ok = true;
        out.ollama.models = models;
        out.ollama.model = s.ollamaModel || pickModel(models);
        if (!models.length) out.ollama.error = 'No models installed';
      } catch (e) {
        out.ollama.error = e.message;
      }
    }
    return out;
  }

  async function testCloud() {
    const c = await cloudStatus(4000);
    if (!c || !c.ok) {
      throw fail('Built-in AI is waiting for an API key in Settings > Secrets.');
    }
    return c;
  }

  TM.ai = { stream, status, testCloud, ollamaTags, pickModel };
})();
