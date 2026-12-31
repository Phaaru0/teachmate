/* TeachMate — storage, settings, small helpers */
(function () {
  'use strict';

  const TM = window.TM = window.TM || {};

  TM.store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem('tm.' + key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem('tm.' + key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    },
    remove(key) {
      try { localStorage.removeItem('tm.' + key); } catch (e) {}
    }
  };

  TM.DEFAULTS = {
    mode: 'auto',
    ollamaUrl: 'http://localhost:11434',
    ollamaModel: '',
    cloudPreset: 'gemini',
    cloudBase: 'https://generativelanguage.googleapis.com/v1beta/openai',
    cloudKey: '',
    cloudModel: 'gemini-flash-latest',
    theme: 'dark',
    country: 'Ghana — GES / NaCCA',
    language: 'English'
  };

  TM.PRESETS = {
    gemini: {
      label: 'Google Gemini (AI Studio — free tier)',
      base: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: 'gemini-flash-latest',
      keyUrl: 'https://aistudio.google.com/apikey'
    },
    groq: {
      label: 'Groq (free tier)',
      base: 'https://api.groq.com/openai/v1',
      // Groq retired older Llama presets for new/free keys (HTTP 404 model not found).
      // GPT-OSS is the current general-purpose chat model there; if a key cannot
      // use it, ai.js asks Groq /models and switches to the best available model.
      model: 'openai/gpt-oss-120b',
      keyUrl: 'https://console.groq.com/keys'
    },
    openrouter: {
      label: 'OpenRouter (free models)',
      base: 'https://openrouter.ai/api/v1',
      model: 'meta-llama/llama-3.3-70b-instruct:free',
      keyUrl: 'https://openrouter.ai/keys'
    },
    custom: { label: 'Custom OpenAI-compatible', base: '', model: '', keyUrl: '' }
  };

  TM.settings = function () {
    const out = Object.assign({}, TM.DEFAULTS, TM.store.get('settings', {}));
    // Older builds saved the retired "gemini-2.0-flash" preset model. Keep Gemini
    // users on the current Flash alias so the free key keeps working.
    if (out.cloudPreset === 'gemini' && out.cloudModel === 'gemini-2.0-flash') {
      out.cloudModel = TM.PRESETS.gemini.model;
    }
    return out;
  };

  TM.saveSettings = function (patch) {
    const next = Object.assign(TM.settings(), patch || {});
    TM.store.set('settings', next);
    return next;
  };

  TM.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  };

  TM.uid = function () {
    return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  TM.dateShort = function (ts) {
    try {
      return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) { return ''; }
  };

  TM.clip = function (s, n) {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1) + '…' : t;
  };

  TM.copyText = async function (text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) {}
      ta.remove();
      return ok;
    }
  };

  TM.download = function (filename, data, mime) {
    const blob = (typeof Blob !== 'undefined' && data instanceof Blob)
      ? data
      : new Blob([data], { type: mime || 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  TM.slug = function (s) {
    return String(s || 'teachmate').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'teachmate';
  };
})();
