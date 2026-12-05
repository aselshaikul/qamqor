import { writeFileSync } from 'node:fs';
import { danger, demo, help } from './server.mjs';
import { parseVideoURL } from './web/video-url.mjs';

async function offlineRequest(path, options = {}) {
  options.signal?.throwIfAborted();
  if (path === '/api/status') {
    return Response.json({ live: false, voice: false, qr: false, sensor: false });
  }
  if (path === '/api/chat') {
    const { text, mode } = JSON.parse(options.body);
    if (typeof text !== 'string' || !text.trim() || text.length > 1500) {
      return Response.json({ error: 'Сұрағыңды қысқаша жазшы.' }, { status: 400 });
    }
    return Response.json({ text: demo(text, mode), demo: true, safety: danger(text) });
  }
  return Response.json({ error: 'Дауыстық қызмет қосылмаған.' }, { status: 503 });
}

export function buildOfflineDemo(html, css, app) {
  const script = [
    danger, demo, parseVideoURL, offlineRequest,
  ].map(fn => fn.toString()).join('\n') + `
const help = ${JSON.stringify(help)};
const qamqorOffline = { request: offlineRequest, parseVideoURL };
${app}
`;
  if (/<\/script/i.test(script) || /<\/style/i.test(css)) {
    throw new Error('Offline assets must not contain closing HTML script or style tags.');
  }

  const styleTag = '<link rel="stylesheet" href="/style.css">';
  const scriptTag = '<script src="/app.js" defer></script>';
  if (!html.includes(styleTag) || !html.includes(scriptTag)) {
    throw new Error('Offline build did not find the stylesheet and script tags.');
  }
  const policy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src blob: https:">';
  const document = html
    .replace(styleTag, () => `${policy}<style>${css}</style>`)
    .replace(scriptTag, () => `<script type="module">${script}</script>`);
  writeFileSync('dist/Qamqor-demo.html', document);
}
