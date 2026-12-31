/* TeachMate — AI layer
   Cloud AI is the primary engine (faster); Ollama is the secondary / offline source.
   1) Cloud AI:
      a) a free OpenAI-compatible key saved in this browser (Gemini AI Studio, Groq,
         OpenRouter or any compatible base URL)   POST {base}/chat/completions
      b) the built-in server AI, used when no browser key is saved
         (only available when the app is served by server.js)   POST /api/ai/stream
   2) Ollama running on this computer (offline)    POST {url}/api/chat
   Modes: auto = Cloud first, Ollama fallback · cloud = Cloud only · ollama = Ollama only. */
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

  /* ------------------------------------------------------------------ */
  /* Ollama (secondary / offline)                                        */
  /* ------------------------------------------------------------------ */
  async function ollamaTags(url, ms) {
    const r = await withTimeout(fetch(trimSlash(url) + '/api/tags'), ms || 2000);
    if (!r.ok) throw fail('Ollama replied HTTP ' + r.status);
    const j = await r.json();
    return (j.models || []).map(m => m.name).filter(Boolean).sort();
  }

  async function resolveOllama(s) {
    const url = trimSlash(s.ollamaUrl || TM.DEFAULTS.ollamaUrl);
    let models = [];
    try {
      models = await ollamaTags(url, 2500);
    } catch (e) {
      throw fail('Ollama is not reachable at ' + url + '. Start the Ollama app (or run "ollama serve") and try again.');
    }
    if (!models.length) throw fail('Ollama is running but has no models. In a terminal run: ollama pull qwen2.5:3b');
    // Use the chosen model when it is installed; otherwise fall back to one that is.
    if (s.ollamaModel && models.includes(s.ollamaModel)) return { url, model: s.ollamaModel };
    return { url, model: pickModel(models) };
  }

  async function* ollamaStream(s, messages, temperature, signal) {
    const { url, model } = await resolveOllama(s);
    // Keep enough context for a full Weekly Pack prompt (several subjects with
    // their curriculum hints + template) plus the reply. Ollama's small default
    // context (4096) silently truncated the prompt, which made small offline
    // models lose the subject list and invent schemes covering every subject
    // and class. Grow the window with the prompt, up to the model's 32k limit.
    const promptChars = (Array.isArray(messages) ? messages : [])
      .reduce((n, m) => n + String((m && m.content) || '').length, 0);
    const lastContent = String((messages && messages[messages.length - 1] && messages[messages.length - 1].content) || '');
    const estimatedReply = /lesson plan/i.test(lastContent) ? 8192 : 6144;
    // Divide by 3 (not 4): slightly over-estimate prompt tokens so the reply
    // always has room and the tail of the prompt is never truncated.
    const needed = Math.ceil(promptChars / 3) + estimatedReply;
    const numCtx = Math.max(8192, Math.min(32768, Math.ceil(needed / 1024) * 1024));
    const r = await fetch(url + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({ model, messages, stream: true, options: { temperature, num_ctx: numCtx, num_predict: estimatedReply } })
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

  /* ------------------------------------------------------------------ */
  /* Cloud AI (primary)                                                  */
  /* ------------------------------------------------------------------ */
  function hasCloudKey(s) {
    return !!(s && String(s.cloudKey || '').trim() && trimSlash(s.cloudBase) && String(s.cloudModel || '').trim());
  }

  function cloudHeaders(s) {
    const h = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + String(s.cloudKey || '').trim() };
    if (/openrouter\.ai/i.test(s.cloudBase || '')) {
      h['HTTP-Referer'] = location.origin || 'http://localhost';
      h['X-Title'] = 'TeachMate';
    }
    return h;
  }

  function errorDetail(text) {
    let t = String(text || '').trim();
    if (!t) return '';
    try {
      const j = JSON.parse(t);
      const e = j && (j.error || j.message || j);
      if (typeof e === 'string') t = e;
      else if (e && (e.message || e.detail)) t = String(e.message || e.detail);
    } catch (e) {}
    return t.replace(/\s+/g, ' ').slice(0, 280);
  }

  function modelsFromJson(j) {
    const arr = (j && (j.data || j.models || j)) || [];
    if (!Array.isArray(arr)) return [];
    return arr.map(m => (typeof m === 'string' ? m : ((m && (m.id || m.name || m.model)) || '')))
      .map(m => String(m).replace(/^models\//, '').trim())
      .filter(Boolean);
  }

  async function fetchProviderModels(base, s, ms) {
    const r = await withTimeout(fetch(trimSlash(base) + '/models', {
      headers: cloudHeaders(s),
      cache: 'no-store'
    }), ms || 15000);
    if (!r.ok) throw fail('HTTP ' + r.status);
    let j = null;
    try { j = await r.json(); } catch (e) {}
    return Array.from(new Set(modelsFromJson(j)));
  }

  /* When a provider answers 404 for the configured model (a preset was retired,
     e.g. Groq's old Llama models, or the account cannot use it), choose the best
     chat model the same key can actually see from the provider's /models list. */
  function pickCloudFallbackModel(s, models, failedModel) {
    const failed = String(failedModel || '').trim();
    const base = String(s.cloudBase || '').toLowerCase();
    const preset = String(s.cloudPreset || '').toLowerCase();
    const isGroq = /groq\.com/.test(base) || preset === 'groq';
    const isOpenRouter = /openrouter\.ai/.test(base) || preset === 'openrouter';
    const isGemini = /generativelanguage\.googleapis\.com/.test(base) || preset === 'gemini';
    const usable = Array.from(new Set((models || []).map(m => String(m || '').trim()).filter(Boolean)))
      .filter(m => m !== failed) // never retry the model that just 404'd
      .filter(m => !/whisper|orpheus|prompt-guard|safeguard|transcribe|-tts|image|audio|realtime|embed|moderation|lyria|nano-banana|video|vision-only/i.test(m));
    if (!usable.length) return '';
    const pickExact = (pool, prefs) => {
      for (const p of prefs) {
        const hit = pool.find(m => m.toLowerCase() === String(p).toLowerCase());
        if (hit) return hit;
      }
      return '';
    };
    if (isGroq) {
      const hit = pickExact(usable, [
        'openai/gpt-oss-120b', 'openai/gpt-oss-20b',
        'llama-3.1-8b-instant', 'llama-3.3-70b-versatile',
        'meta-llama/llama-4-maverick-17b-128e-instruct',
        'meta-llama/llama-4-scout-17b-16e-instruct',
        'qwen/qwen3-32b', 'qwen/qwen3.8-27b'
      ]);
      return hit || usable.find(m => /gpt-oss|llama|qwen|deepseek|mistral|gemma/i.test(m)) || usable[0];
    }
    if (isOpenRouter) {
      const free = usable.filter(m => /:free$/i.test(m));
      const pool = free.length ? free : usable;
      const hit = pickExact(pool, [
        'meta-llama/llama-3.3-70b-instruct:free',
        'qwen/qwen3-235b-a22b:free',
        'deepseek/deepseek-chat-v3-0324:free',
        'google/gemma-3-27b-it:free',
        'mistralai/mistral-small-3.2-24b-instruct:free'
      ]);
      return hit || pool.find(m => /llama|qwen|deepseek|gpt-oss|gemma|mistral/i.test(m)) || pool[0];
    }
    if (isGemini) {
      const hit = pickExact(usable, [
        'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite',
        'gemini-2.0-flash', 'gemini-3-flash-preview'
      ]);
      return hit || usable.find(m => /gemini.*flash/i.test(m)) || usable.find(m => /gemini/i.test(m)) || usable[0];
    }
    return usable.find(m => /gpt-oss|llama|qwen|deepseek|gemini|mistral|gemma|gpt-4|gpt-3\.5/i.test(m)) || usable[0];
  }

  /* Direct browser → provider streaming with the teacher's own (free) API key. */
  async function* cloudKeyStream(s, messages, temperature, signal) {
    const base = trimSlash(s.cloudBase);
    let model = String(s.cloudModel || '').trim();

    const post = (maxTokens, useModel) => fetch(base + '/chat/completions', {
      method: 'POST',
      headers: cloudHeaders(s),
      signal,
      body: JSON.stringify({ model: useModel || model, messages, temperature, stream: true, max_tokens: maxTokens })
    });

    const networkError = e => {
      if (e && (e.name === 'AbortError' || /^Cloud AI /.test(e.message || ''))) return e;
      return fail('Could not reach ' + base + ' (' + (e.message || 'network error') + '). Check your internet connection or the base URL in Settings.');
    };

    const requestOnce = async (useModel) => {
      let r;
      try {
        r = await post(8192, useModel);
        // A few OpenAI-compatible endpoints cap max_tokens lower than 8192; retry once safely.
        if (r.status === 400) {
          const detail = errorDetail(await r.text());
          if (/max_tokens|max_completion_tokens|max output|maximum.*tokens/i.test(detail)) {
            r = await post(4096, useModel);
          } else {
            throw fail('Cloud AI rejected the request (HTTP 400)' + (detail ? ' — ' + detail : '') + '. Check the model name in Settings.');
          }
        }
      } catch (e) {
        throw networkError(e);
      }
      return r;
    };

    let r = await requestOnce(model);
    let available = [];
    let firstDetail = '';

    if (r.status === 404) {
      try { firstDetail = errorDetail(await r.text()); } catch (e) {}
      // Ask the provider which models this key can use, then retry once with
      // the best available chat model instead of failing immediately.
      let fallback = '';
      try {
        available = await fetchProviderModels(base, s, 15000);
        fallback = pickCloudFallbackModel(s, available, model);
      } catch (e) {}
      if (fallback) {
        const r2 = await requestOnce(fallback);
        if (r2.ok) {
          const oldModel = model;
          model = fallback;
          try { TM.saveSettings({ cloudModel: model }); } catch (e) {}
          if (TM.host && TM.host.toast) {
            try { TM.host.toast('Cloud AI: "' + oldModel + '" is not available on this key, so TeachMate switched to "' + model + '".', 'good'); } catch (e) {}
          }
          r = r2;
        } else {
          model = fallback;
          r = r2;
        }
      }
    }

    if (!r.ok) {
      let detail = '';
      try { detail = errorDetail(await r.text()); } catch (e) {}
      if (r.status === 401 || r.status === 403) throw fail('Cloud API key rejected (HTTP ' + r.status + '). Check the key in Settings.');
      if (r.status === 404) {
        const availNote = available.length
          ? ' This key can use: ' + available.slice(0, 8).join(', ') + (available.length > 8 ? ', …' : '') + '.'
          : '';
        const bodyNote = detail || firstDetail ? ' (' + (detail || firstDetail) + ')' : '';
        throw fail('Model "' + model + '" was not found at this provider (HTTP 404)' + bodyNote + '.' + availNote + ' Check the Base URL and model name in Settings.');
      }
      if (r.status === 429) throw fail('Cloud free-tier rate limit reached (HTTP 429). Wait a minute, or use Auto mode so Ollama can step in.');
      throw fail('Cloud AI error ' + r.status + (detail ? ' — ' + detail : ''));
    }

    const ctype = (r.headers.get('content-type') || '').toLowerCase();
    // Some gateways ignore stream:true and answer with one JSON object.
    if (ctype.includes('application/json')) {
      let j = null;
      try { j = await r.json(); } catch (e) {}
      const choice = j && j.choices && j.choices[0];
      const c = choice && ((choice.message && choice.message.content) || choice.text);
      if (c) { yield c; return; }
      throw fail('Cloud AI returned an unexpected response. Check the model name in Settings.');
    }

    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = '';

    function* emit(raw) {
      let line = String(raw || '').trim();
      if (!line || line.startsWith(':')) return;
      if (line.startsWith('data:')) line = line.slice(5).trim();
      if (!line || line === '[DONE]') return;
      let j;
      try { j = JSON.parse(line); } catch (e) { return; }
      if (j.error) throw fail(String((j.error && j.error.message) || j.error));
      const choice = j.choices && j.choices[0];
      if (!choice) return;
      const c = (choice.delta && typeof choice.delta.content === 'string' && choice.delta.content) ||
        (choice.message && typeof choice.message.content === 'string' && choice.message.content) ||
        (typeof choice.text === 'string' && choice.text) || '';
      if (c) yield c;
    }

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, idx);
        buf = buf.slice(idx + 1);
        for (const c of emit(line)) yield c;
      }
    }
    buf += dec.decode();
    for (const c of emit(buf)) yield c;
  }

  /* Built-in server AI (only when served through server.js). */
  async function* cloudServerStream(messages, signal) {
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
      if (e && e.name === 'AbortError') throw e;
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

    // Static hosting (or a host without the AI endpoint) sometimes answers with the HTML shell.
    const ctype = (r.headers.get('content-type') || '').toLowerCase();
    if (ctype.includes('text/html')) {
      throw fail('No cloud key saved and the built-in AI server is not available on this address. Paste a free cloud API key in Settings, or use Ollama.');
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
              if (e && e.message && !/JSON|Unexpected/i.test(e.message)) throw e;
            }
          }
        }
        break;
      }
    }
  }

  async function* cloudStream(s, messages, temperature, signal) {
    if (hasCloudKey(s)) {
      yield* cloudKeyStream(s, messages, temperature, signal);
    } else {
      yield* cloudServerStream(messages, signal);
    }
  }

  function providerOrder(s) {
    if (s.mode === 'ollama') return ['ollama'];
    if (s.mode === 'cloud') return ['cloud'];
    // Auto: Cloud AI first because it is faster; Ollama is the automatic backup.
    // When the browser already knows it is offline, try the local Ollama engine
    // first so Generate starts straight away instead of waiting on a dead cloud.
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    return offline ? ['ollama', 'cloud'] : ['cloud', 'ollama'];
  }

  const providerName = p => (p === 'ollama' ? 'Ollama' : 'Cloud AI');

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
        errors.push(providerName(p) + ': returned an empty response');
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        errors.push(providerName(p) + ': ' + (e.message || e));
        if (emitted) throw fail(errors.join(' · '));
      }
    }

    let msg = errors.join(' · ') || 'No AI provider is available. Check Settings.';
    if (s.mode === 'cloud' && !hasCloudKey(s)) {
      msg += ' Tip: choose Auto so Ollama can step in when the cloud is not set up.';
    }
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (offline && s.mode !== 'ollama') {
      msg += ' You appear to be offline: start Ollama on this computer for offline generation, or reconnect for Cloud AI.';
    }
    throw fail(msg);
  }

  /* ------------------------------------------------------------------ */
  /* Status & connection tests                                           */
  /* ------------------------------------------------------------------ */
  async function cloudStatus(ms) {
    const r = await withTimeout(fetch('/api/ai/status', { cache: 'no-store' }), ms || 3000);
    if (!r.ok) throw fail('Built-in AI server not available (HTTP ' + r.status + ')');
    const ctype = (r.headers.get('content-type') || '').toLowerCase();
    if (!ctype.includes('json')) throw fail('Built-in AI server not available on this address');
    try {
      return await r.json();
    } catch (e) {
      throw fail('Built-in AI server not available on this address');
    }
  }

  async function status() {
    const s = TM.settings();
    const out = {
      mode: s.mode,
      healed: false,
      cloud: { ok: false, model: '', via: '', error: '' },
      ollama: { ok: false, models: [], model: s.ollamaModel, error: '' }
    };

    if (s.mode !== 'ollama') {
      if (hasCloudKey(s)) {
        // A saved browser key is used directly; no network probe needed for status.
        out.cloud.ok = true;
        out.cloud.via = 'key';
        out.cloud.model = s.cloudModel;
      } else {
        try {
          const c = await cloudStatus(2500);
          out.cloud.ok = !!(c && c.ok);
          out.cloud.model = (c && c.model) || '';
          out.cloud.via = out.cloud.ok ? 'server' : '';
          if (!out.cloud.ok) out.cloud.error = 'No API key saved';
        } catch (e) {
          out.cloud.error = e.message;
        }
      }
    }

    // Probe Ollama in Auto/Ollama, and also in Cloud mode when the cloud isn't usable,
    // so we can fall back (and heal a stale "Cloud only" setting).
    if (s.mode !== 'cloud' || !out.cloud.ok) {
      try {
        const models = await ollamaTags(s.ollamaUrl, 2500);
        out.ollama.models = models;
        if (!models.length) {
          out.ollama.error = 'No models installed — run: ollama pull qwen2.5:3b';
        } else {
          out.ollama.ok = true;
          // Keep only a model that is actually installed; otherwise use the best pick.
          const wanted = (s.ollamaModel && models.includes(s.ollamaModel)) ? s.ollamaModel : pickModel(models);
          out.ollama.model = wanted;
          if (wanted !== s.ollamaModel) {
            try { TM.saveSettings({ ollamaModel: wanted }); } catch (e) {}
          }
        }
      } catch (e) {
        out.ollama.error = e.message;
      }
    }

    // "Cloud only" with no usable cloud but Ollama ready: switch to Auto so Generate works.
    if (s.mode === 'cloud' && !out.cloud.ok && out.ollama.ok) {
      try { TM.saveSettings({ mode: 'auto' }); } catch (e) {}
      out.mode = 'auto';
      out.healed = true;
    }
    return out;
  }

  async function testCloud(overrides) {
    const s = Object.assign({}, TM.settings(), overrides || {});
    if (hasCloudKey(s)) {
      const base = trimSlash(s.cloudBase);
      let r;
      try {
        r = await withTimeout(fetch(base + '/models', { headers: cloudHeaders(s), cache: 'no-store' }), 15000);
      } catch (e) {
        if (e && /Timed out/i.test(e.message || '')) throw fail('Timed out — check your internet connection or the base URL.');
        throw fail('Could not reach ' + base + ' — check your internet connection or the base URL.');
      }
      if (!r.ok) {
        let detail = '';
        try { detail = errorDetail(await r.text()); } catch (e) {}
        if (r.status === 401 || r.status === 403) throw fail('API key rejected (HTTP ' + r.status + '). Check the key.');
        if (r.status === 404) throw fail('This base URL has no /models endpoint (HTTP 404). Check the base URL.');
        throw fail('HTTP ' + r.status + (detail ? ' — ' + detail : ''));
      }
      let j = null;
      try { j = await r.json(); } catch (e) {}
      const models = Array.from(new Set(modelsFromJson(j)));
      let model = String(s.cloudModel || '').trim();
      let switchedFrom = '';
      if (models.length && model && models.indexOf(model) === -1) {
        const fallback = pickCloudFallbackModel(s, models, '');
        if (fallback) {
          switchedFrom = model;
          model = fallback;
          try { TM.saveSettings({ cloudModel: fallback }); } catch (e) {}
        }
      }
      return { ok: true, via: 'key', model, switchedFrom, models };
    }
    const c = await cloudStatus(4000);
    if (!c || !c.ok) {
      throw fail('No cloud key saved, and the built-in AI server has no key. Paste a free cloud API key above (or run server.js with GEMINI_API_KEY).');
    }
    return { ok: true, via: 'server', model: c.model || '', models: [] };
  }

  TM.ai = { stream, status, testCloud, ollamaTags, pickModel, hasCloudKey };
})();
