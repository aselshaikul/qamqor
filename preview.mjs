import http from 'node:http';
import { existsSync } from 'node:fs';
import app from './dist/server/index.js';
import { didLocal } from './did-local.mjs';

const port = 4173;
const localOrigin = 'http://localhost:4173';
const networkDemo = process.argv.includes('--network-demo');
const adultTest = process.argv.includes('--adult-test');

if (networkDemo && adultTest) {
  throw new Error('--adult-test requires the local preview.');
}

let env = {};
if (!networkDemo) {
  for (const file of ['.env.local', '.env.did.local']) {
    if (existsSync(file)) {
      try {
        process.loadEnvFile(file);
      } catch {
        console.error('Құпия баптау файлы оқылмады. .env.local пішімін тексеріңіз.');
        process.exit(1);
      }
    }
  }
  const names = [
    'AI_API_KEY', 'AI_BASE_URL', 'AI_MODEL', 'STT_MODEL', 'TTS_MODEL',
    'TTS_VOICE', 'CHILD_DATA_REVIEWED', 'PROVIDER_ZDR_CONFIRMED',
    'KK_VOICE_REVIEWED', 'DID_API_KEY',
  ];
  env = Object.fromEntries(names.map(name => [name, process.env[name]]));
}

const configuredOrigin = networkDemo && process.env.QAMQOR_PREVIEW_ORIGIN;
const previewOrigin = configuredOrigin ? new URL(configuredOrigin).origin : null;
if (configuredOrigin && (!/^https?:\/\//.test(previewOrigin) || configuredOrigin !== previewOrigin)) {
  throw new Error('QAMQOR_PREVIEW_ORIGIN must be an HTTP(S) origin without a path.');
}

function requestOrigin(req) {
  if (!networkDemo) {
    return req.headers.host === 'localhost:4173' ? localOrigin : null;
  }
  if (previewOrigin) return previewOrigin;

  const authority = req.headers.host;
  if (!authority || !/^[a-z0-9.:[\]-]+$/i.test(authority)) return null;
  const scheme = req.headers.origin?.startsWith('https://') ? 'https' : 'http';
  return new URL(`${scheme}://${authority}`).origin;
}

const bindAddress = networkDemo ? '0.0.0.0' : '127.0.0.1';
http.createServer(async (req, res) => {
  try {
    const origin = requestOrigin(req);
    if (!origin || !req.url.startsWith('/')) {
      res.writeHead(403).end('Invalid request origin');
      return;
    }
    const url = new URL(req.url, origin);
    if (url.origin !== origin) {
      res.writeHead(403).end('Invalid request origin');
      return;
    }

    let runtime = env;
    const avatar = url.pathname.startsWith('/api/adult-test/avatar/');
    if (url.pathname === '/adult-test' || url.pathname.startsWith('/api/adult-test/')) {
      if (!adultTest && !avatar) {
        res.writeHead(404).end('Adult test disabled');
        return;
      }
      if (url.pathname === '/adult-test') {
        url.pathname = '/';
      } else if (!avatar) {
        url.pathname = url.pathname.replace('/api/adult-test/', '/api/');
        runtime = { ...env, ADULT_TEST_ONLY: 'true' };
      }
    }

    const body = ['GET', 'HEAD'].includes(req.method)
      ? undefined
      : await Array.fromAsync(req).then(chunks => Buffer.concat(chunks));
    const request = new Request(url, { method: req.method, headers: req.headers, body });
    const response = avatar
      ? await didLocal(request, env, adultTest)
      : await app.fetch(request, runtime);
    res.writeHead(response.status, {
      ...Object.fromEntries(response.headers),
      'Cache-Control': 'no-store',
    });
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500).end('Preview error');
  }
}).listen(port, bindAddress, () => {
  const mode = networkDemo ? `Network demo: ${bindAddress}:${port}`
    : `Local: ${localOrigin}${adultTest ? '/adult-test' : ''}`;
  console.log(mode);
});
