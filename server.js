// Zero-dependency server: static pages + Server-Sent Events (down) + POST (up). State lives in memory only.
const http = require('http'), fs = require('fs'), path = require('path');
const rooms = new Map();
const room = code => {
  if (!rooms.has(code)) rooms.set(code, { key: null, mode: 'search', force: null, s: new Set(), p: new Set(), seq: {}, at: Date.now() });
  const r = rooms.get(code); r.at = Date.now(); return r;
};
const send = (set, msg) => set.forEach(res => res.write(`data: ${JSON.stringify(msg)}\n\n`));
const state = r => ({ type: 'state', mode: r.mode, force: r.force });

const SUITS = { S: ['♠', '#111'], H: ['♥', '#c8102e'], C: ['♣', '#111'], D: ['♦', '#c8102e'] };
function card(v, s) {
  const [sym, col] = SUITS[s];
  const corner = `<text x="34" y="56" font-size="44" text-anchor="middle">${v}</text><text x="34" y="98" font-size="40" text-anchor="middle">${sym}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420" width="600" height="840" fill="${col}" font-family="Georgia,serif"><rect x="3" y="3" width="294" height="414" rx="18" fill="#fff" stroke="#bbb" stroke-width="3"/>${corner}<g transform="rotate(180 150 210)">${corner}</g><text x="150" y="265" font-size="160" text-anchor="middle">${sym}</text></svg>`;
}

function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  let m;
  if ((m = url.pathname.match(/^\/manifest\/(\d{4})\.json$/))) {
    res.writeHead(200, { 'content-type': 'application/manifest+json' });
    return res.end(JSON.stringify({ id: `/p/${m[1]}`, name: 'Calculator', short_name: 'Calculator', start_url: `/p/${m[1]}`, scope: '/p/', display: 'standalone', orientation: 'portrait', background_color: '#000000', theme_color: '#000000',
      icons: [192, 512].map(n => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })) }));
  }
  if ((m = url.pathname.match(/^\/icon-(192|512)\.png$/))) {
    res.writeHead(200, { 'content-type': 'image/png' });
    return fs.createReadStream(path.join(__dirname, 'public', `icon-${m[1]}.png`)).pipe(res);
  }
  const page = (file, type = 'text/html; charset=utf-8') => {
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store', 'referrer-policy': 'strict-origin-when-cross-origin' });
    fs.createReadStream(path.join(__dirname, 'public', file)).pipe(res);
  };
  if (/^\/s\/\d{4}$/.test(url.pathname)) return page('spectator.html');
  if (/^\/p\/\d{4}$/.test(url.pathname)) return page('performer.html');
  if ((m = url.pathname.match(/^\/card\/(A|[2-9]|10|J|Q|K)([SHCD])\.svg$/))) {
    res.writeHead(200, { 'content-type': 'image/svg+xml' }); return res.end(card(m[1], m[2]));
  }
  if ((m = url.pathname.match(/^\/events\/(\d{4})\/(s|p)$/))) {
    const r = room(m[1]), role = m[2];
    if (role === 'p') {
      const k = url.searchParams.get('k');
      if (!k || (r.key && r.key !== k)) { res.writeHead(403); return res.end(); }
      r.key = k;
    }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', 'x-accel-buffering': 'no' });
    r[role].add(res);
    res.write(`data: ${JSON.stringify(state(r))}\n\n`);
    send(r.p, { type: 'presence', count: r.s.size });
    const beat = setInterval(() => { r.at = Date.now(); res.write(': hb\n\n'); }, 20000);
    req.on('close', () => { clearInterval(beat); r[role].delete(res); send(r.p, { type: 'presence', count: r.s.size }); });
    return;
  }
  if (req.method === 'POST' && (m = url.pathname.match(/^\/api\/(\d{4})\/(s|p)$/))) {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 4000) req.destroy(); });
    req.on('end', () => {
      let b; try { b = JSON.parse(body); } catch { res.writeHead(400); return res.end(); }
      if (!b || typeof b !== 'object') { res.writeHead(400); return res.end(); }
      const r = room(m[1]);
      if (m[2] === 's') {
        if (['typing', 'submit', 'words'].includes(b.type)) {
          // drop late-arriving older messages
          const id = `${b.client}:${b.type}`;
          if (!(b.seq <= r.seq[id])) { r.seq[id] = b.seq; send(r.p, b); }
        }
      } else {
        if (!r.key || b.k !== r.key) { res.writeHead(403); return res.end(); }
        if (b.type === 'force') r.force = b.force;
        if (b.type === 'mode') r.mode = b.mode === 'article' ? 'article' : 'search';
        if (b.type === 'reset') { r.force = null; r.seq = {}; send(r.s, { type: 'exit' }); }
        send(r.s, state(r));
      }
      res.writeHead(204); res.end();
    });
    return;
  }
  res.writeHead(404); res.end('Not found');
}
setInterval(() => rooms.forEach((r, c) => { if (Date.now() - r.at > 6 * 3600e3) rooms.delete(c); }), 600e3).unref();
const port = process.env.PORT || 3000;
http.createServer(handle).listen(port, () => console.log(`Spectator http://localhost:${port}/s/1234\nPerformer http://localhost:${port}/p/1234`));
