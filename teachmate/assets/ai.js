/* TeachMate — AI layer
   Two free providers:
   1) Ollama running on this computer (offline)  POST {url}/api/chat
   2) Any OpenAI-compatible free API (online)    POST {base}/chat/completions
   Auto mode prefers Ollama and falls back to the cloud key. */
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

  function cloudHeaders(s) {
    const h = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.cloudKey };
    if (/openrouter\.ai/i.test(s.cloudBase)) {
      h['HTTP-Referer'] = location.origin || 'http://localhost';
      h['X-Title'] = 'TeachMate';
    }
    return h;
  }

  async function* cloudStream(s, messages, temperature, signal) {
    const base = trimSlash(s.cloudBase);
    if (!base) throw fail('No cloud base URL set. Open Settings.');
    if (!s.cloudKey) throw fail('No cloud API key set. Open Settings.');
    if (!s.cloudModel) throw fail('No cloud model set. Open Settings.');

    let r;
    try {
      r = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers: cloudHeaders(s),
        signal,
        body: JSON.stringify({
          model: s.cloudModel,
          messages,
          temperature,
          stream: true,
          max_tokens: 4096
        })
      });
    } catch (e) {
      throw fail('Could not reach ' + base + ' (' + e.message + '). Check your internet connection or the base URL.');
    }

    if (!r.ok) {
      let detail = '';
      try { detail = (await r.text()).slice(0, 400); } catch (e) {}
      if (r.status === 401 || r.status === 403) throw fail('API key rejected (HTTP ' + r.status + '). Check the key in Settings.');
      if (r.status === 404) throw fail('Model "' + s.cloudModel + '" not found at this provider (HTTP 404).');
      if (r.status === 429) throw fail('Free-tier rate limit reached. Wait a minute or switch to Ollama.');
      throw fail('Cloud error ' + r.status + (detail ? ' — ' + detail : ''));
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
        let line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line || line.startsWith(':')) continue;
        if (line.startsWith('data:')) line = line.slice(5).trim();
        if (line === '[DONE]') return;
        let j;
        try { j = JSON.parse(line); } catch (e) { continue; }
        if (j.error) throw fail(String(j.error.message || j.error));
        const choice = j.choices && j.choices[0];
        const c = choice && ((choice.delta && choice.delta.content) || (choice.message && choice.message.content));
        if (c) yield c;
      }
    }
  }

  function providerOrder(s) {
    if (s.mode === 'ollama') return ['ollama'];
    if (s.mode === 'cloud') return ['cloud'];
    return s.cloudKey ? ['ollama', 'cloud'] : ['ollama'];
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
          : cloudStream(s, messages, temperature, signal);
        for await (const chunk of gen) {
          emitted = true;
          yield chunk;
        }
        if (emitted) return;
        errors.push((p === 'ollama' ? 'Ollama' : 'Cloud') + ': returned an empty response');
      } catch (e) {
        errors.push((p === 'ollama' ? 'Ollama' : 'Cloud') + ': ' + (e.message || e));
        if (emitted) throw fail(errors.join(' · '));
      }
    }

    throw fail(errors.join(' · ') || 'No AI provider is set up. Open Settings to connect Ollama or add a free API key.');
  }

  async function status() {
    const s = TM.settings();
    const out = {
      mode: s.mode,
      ollama: { ok: false, models: [], model: s.ollamaModel, error: '' },
      cloud: { ok: !!s.cloudKey, model: s.cloudModel, error: s.cloudKey ? '' : 'No key saved' }
    };

    if (s.mode !== 'cloud') {
      try {
        const models = await ollamaTags(s.ollamaUrl, 1800);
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

  async function testCloud(s) {
    const base = trimSlash(s.cloudBase);
    if (!base) throw fail('Set a base URL first.');
    if (!s.cloudKey) throw fail('Paste an API key first.');
    let r;
    try {
      r = await fetch(base + '/models', { headers: { Authorization: 'Bearer ' + s.cloudKey } });
    } catch (e) {
      throw fail('Network or CORS problem: ' + e.message);
    }
    if (!r.ok) {
      let t = '';
      try { t = (await r.text()).slice(0, 220); } catch (e) {}
      throw fail('HTTP ' + r.status + (t ? ' — ' + t : ''));
    }
    let j = null;
    try { j = await r.json(); } catch (e) {}
    const models = ((j && (j.data || j.models)) || []).map(m => m.id || m.name).filter(Boolean);
    return models;
  }

  TM.ai = { stream, status, testCloud, ollamaTags, pickModel };
})();
