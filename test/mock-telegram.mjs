import http from 'node:http';
export function startMockTelegram(port = 0, { failFirst = 0 } = {}) {
  const calls = []; let failures = failFirst;
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      const method = req.url.split('/').pop();
      const tokenOk = req.url.startsWith('/bot123456:TEST-TOKEN/');
      if (failures > 0) { failures--; res.writeHead(502, { 'content-type': 'application/json' }); return res.end('{"ok":false,"description":"Bad Gateway"}'); }
      calls.push({ method, tokenOk, contentType: req.headers['content-type'], size: body.length, text: body.toString('latin1').slice(0, 6000) });
      res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, result: { message_id: calls.length } }));
    });
  });
  return new Promise(r => server.listen(port, '127.0.0.1', () => r({ server, calls, port: server.address().port })));
}
if (process.argv[1].endsWith('mock-telegram.mjs')) startMockTelegram(Number(process.argv[2] || 3999)).then(({ calls }) => { setInterval(() => { process.stdout.write(`\rcalls: ${calls.map(c => c.method).join(',')}   `); }, 1000); });
