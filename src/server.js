'use strict';
const http = require('node:http');
const { assignOrder, DEMO_RIDERS } = require('./agent');

const queue = [];
const PORT = process.env.PORT || 8080;

function send(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'application/json' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body, null, 2));
}

const PAGE = '<!doctype html><html><head><meta charset="utf-8">' +
  '<title>Oruva Dispatch Agent</title></head><body style="font-family:sans-serif;max-width:720px;margin:40px auto;padding:0 16px">' +
  '<h1>Oruva Dispatch Agent</h1>' +
  '<p>Live demo for Fly.io Hack-mas. Scores riders by pickup zone, vehicle fit, load, rating and SLA risk. A human dispatcher confirms every assignment.</p>' +
  '<button id="run" style="font-size:18px;padding:10px 18px">Run dispatch demo</button>' +
  '<pre id="out" style="background:#111;color:#0f0;padding:16px;overflow:auto"></pre>' +
  '<script>document.getElementById("run").onclick=async()=>{' +
  'const r=await fetch("/dispatch",{method:"POST",headers:{"Content-Type":"application/json"},' +
  'body:JSON.stringify({order:{id:"demo-1",pickupZone:"Ikeja",dropoffZone:"Yaba",weightKg:2,parcelSize:"small",slaMinutes:60}})});' +
  'document.getElementById("out").textContent=JSON.stringify(await r.json(),null,2);};</scr' + 'ipt></body></html>';

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/') return send(res, 200, PAGE, 'text/html; charset=utf-8');
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, queued: queue.length });
  if (req.method === 'GET' && req.url === '/queue') return send(res, 200, { queue });
  if (req.method === 'POST' && req.url === '/dispatch') {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 100000) req.destroy(); });
    req.on('end', () => {
      let body = {};
      try { body = raw ? JSON.parse(raw) : {}; } catch { return send(res, 400, { error: 'invalid JSON' }); }
      const order = body.order || body;
      if (!order.pickupZone) return send(res, 400, { error: 'order.pickupZone is required' });
      const result = assignOrder(order, body.riders || DEMO_RIDERS, queue);
      if (result.status !== 'assigned') queue.push({ order, result });
      return send(res, 200, result);
    });
    return;
  }
  return send(res, 404, { error: 'not found' });
});

if (require.main === module) server.listen(PORT, () => console.log('Oruva Dispatch Agent listening on ' + PORT));
module.exports = server;
