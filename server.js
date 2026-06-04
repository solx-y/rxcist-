const express = require('express');
const path = require('path');
const { URL } = require('url');
const app = express();
const STATIC_ROOT = path.join(__dirname);
const PROXY_TIMEOUT = 120000;

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  next();
});

app.use('/proxy', express.raw({ type: '*/*', limit: '20mb' }));

app.options('/proxy', (req, res) => {
  res.sendStatus(204);
});

app.get('/proxy', async (req, res) => {
  const target = req.query.url;
  if (!target) {
    return res.status(400).json({ error: 'Missing url parameter' });
  }

  try {
    const url = new URL(target);
    console.log(`[proxy] GET ${url.toString()}`);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PROXY_TIMEOUT);
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: filterHeaders(req.headers),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    forwardResponse(response, res);
  } catch (error) {
    console.error('[proxy] GET error', error);
    res.status(502).json({ error: 'Proxy request failed', details: String(error) });
  }
});

app.post('/proxy', async (req, res) => {
  const target = req.query.url;
  if (!target) {
    return res.status(400).json({ error: 'Missing url parameter' });
  }

  try {
    const url = new URL(target);
    console.log(`[proxy] POST ${url.toString()}`);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PROXY_TIMEOUT);
    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: filterHeaders(req.headers),
      body: req.body.length ? req.body : undefined,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    forwardResponse(response, res);
  } catch (error) {
    console.error('[proxy] POST error', error);
    res.status(502).json({ error: 'Proxy request failed', details: String(error) });
  }
});

app.use(express.static(STATIC_ROOT));

app.get('*', (req, res) => {
  res.sendFile(path.join(STATIC_ROOT, 'index.html'));
});

function filterHeaders(headers) {
  const out = {};
  for (const [key, value] of Object.entries(headers || {})) {
    if (key.toLowerCase() === 'host') continue;
    if (key.toLowerCase() === 'content-length') continue;
    out[key] = value;
  }
  return out;
}

function forwardResponse(source, target) {
  target.status(source.status);
  source.headers.forEach((value, name) => {
    if (name.toLowerCase() === 'content-encoding') return;
    if (name.toLowerCase() === 'transfer-encoding') return;
    target.setHeader(name, value);
  });
  if (source.body) {
    source.body.pipe(target);
  } else {
    source.text().then((body) => target.send(body));
  }
}

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Vibe Editor server listening on http://localhost:${PORT}`);
});
