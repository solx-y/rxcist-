import { getSettings } from './settings.js';
import { showToast } from './ui.js';

const defaultTimeout = 120000;

function createProxyUrl(target) {
  return `/proxy?url=${encodeURIComponent(target)}`;
}

function filterHeaders(headers) {
  const out = {};
  for (const [key, value] of Object.entries(headers || {})) {
    if (!value) continue;
    if (['host', 'content-length'].includes(key.toLowerCase())) continue;
    out[key] = value;
  }
  return out;
}

export async function fetchModelsCached() {
  const config = getSettings();
  const cache = window.VE?.modelCache || {};
  const now = Date.now();
  if (cache.timestamp && now - cache.timestamp < 3600 * 1000 && cache.models) {
    return cache.models;
  }

  const url = createProxyUrl(`${config.baseUrl.replace(/\/$/, '')}/models`);
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw response;
  }

  const payload = await response.json();
  const models = Array.isArray(payload.data) ? payload.data.map((item) => item.id || item.name).filter(Boolean) : [];
  window.VE = window.VE || {};
  window.VE.modelCache = { models, timestamp: now };
  return models;
}

export async function sendChatRequest(messages, onToken, signal) {
  const config = getSettings();
  const url = createProxyUrl(`${config.baseUrl.replace(/\/$/, '')}/chat/completions`);
  const payload = {
    model: config.model,
    temperature: config.temperature,
    max_tokens: config.maxTokens,
    stream: true,
    messages,
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    if (response.status === 401) {
      showToast('Invalid API key. Check Settings.', 'error');
    } else if (response.status === 429) {
      showToast('Rate limit hit. Wait a moment.', 'error');
    } else if (response.status >= 500) {
      showToast('Server error. Retry when ready.', 'error');
    }
    const text = await response.text();
    const error = new Error(`API error ${response.status}: ${text}`);
    error.status = response.status;
    throw error;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop();

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line === 'data: [DONE]') {
        onToken(null, true);
        return;
      }
      if (!line.startsWith('data:')) continue;
      const chunk = line.replace(/^data:\s*/, '');
      try {
        const json = JSON.parse(chunk);
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) {
          onToken(delta, false);
        }
      } catch (err) {
        console.warn('Stream parse error', err, rawLine);
      }
    }
  }
  onToken(null, true);
}

export async function testConnection() {
  const config = getSettings();
  const url = createProxyUrl(`${config.baseUrl.replace(/\/$/, '')}/models`);
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(defaultTimeout),
  });

  if (!response.ok) {
    throw response;
  }
  return response.json();
}
