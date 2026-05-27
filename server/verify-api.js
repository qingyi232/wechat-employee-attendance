const http = require('http');

function req(opts) {
  return new Promise((resolve, reject) => {
    const r = http.request(opts, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve(JSON.parse(d)));
    });
    r.on('error', reject);
    if (opts.body) r.write(opts.body);
    r.end();
  });
}

(async () => {
  const login = await req({
    hostname: 'localhost', port: 3000, path: '/api/auth/dev-login', method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '13800138001' })
  });
  const token = login.data.token;

  const ranking = await req({
    hostname: 'localhost', port: 3000, path: '/api/attendance/ranking', method: 'GET',
    headers: { Authorization: 'Bearer ' + token }
  });
  ranking.data.slice(0, 3).forEach(u => console.log(`${u.rank}. ${u.name} (${u.punctualRate}%)`));
})();
