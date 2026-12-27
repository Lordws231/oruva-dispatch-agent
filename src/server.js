'use strict';
const http = require('node:http');
const { handleRequest } = require('./agent');

const PORT = process.env.PORT || 8080;
const history = [];

function send(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'application/json' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body, null, 2));
}

const PAGE = '<!doctype html><html><head><meta charset="utf-8">' +
  '<title>Oruva Dispatch Agent</title></head>' +
  '<body style="font-family:sans-serif;max-width:720px;margin:40px auto;padding:0 16px">' +
  '<h1>Oruva Dispatch Agent</h1>' +
  '<p>Fly.io Hack-mas demo. Ask for a ride in English, Nigerian Pidgin or Yoruba. ' +
  'Fixed fare quote, no surge. The dispatch summary posts through a Sprite connector when configured.</p>' +
  '<textarea id="msg" rows="3" style="width:100%;font-size:18px">Abeg, I wan go Yaba from Ikeja</textarea><br><br>' +
  '<button id="run" style="font-size:18px;padding:10px 18px">Run dispatch demo</button>' +
  '<pre id="out" style="background:#111;color:#0f0;padding:16px;overflow:auto;white-space:pre-wrap"></pre>' +
  '<script>document.getElementById("run").onclick=async()=>{' +
  'const r=await fetch("/dispatch",{method:"POST",headers:{"Content-Type":"application/json"},' +
  'body:JSON.stringify({text:document.getElementById("msg").value})});' +
  'document.getElementById("out").textContent=JSON.stringify(await r.json(),null,2);};</scr' + 'ipt></body></html>';

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/') return send(res, 200, PAGE, 'text/html; charset=utf-8');
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, dispatches: history.length });
  if (req.method === 'POST' && req.url === '/dispatch') {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 100000) req.destroy(); });
    req.on('end', async () => {
      let body = {};
      try { body = raw ? JSON.parse(raw) : {}; } catch { return send(res, 400, { error: 'invalid JSON' }); }
      try {
        const result = await handleRequest(body.text ? body.text : body);
        if (result.ok) history.push(result.summary);
        return send(res, result.ok ? 200 : 400, result);
      } catch (err) { return send(res, 502, { error: 'connector failed', detail: String(err && err.message || err) }); }
    });
    return;
  }
  return send(res, 404, { error: 'not found' });
});

if (require.main === module) server.listen(PORT, () => console.log('Oruva Dispatch Agent listening on ' + PORT));
module.exports = server;
