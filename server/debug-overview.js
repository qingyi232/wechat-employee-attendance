const http = require('http');
function req(opts) {
  return new Promise((resolve, reject) => {
    const r = http.request(opts, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => resolve(JSON.parse(d))); });
    r.on('error', reject); if (opts.body) r.write(opts.body); r.end();
  });
}
(async () => {
  const login = await req({ hostname:'localhost', port:3000, path:'/api/auth/dev-login', method:'POST',
    headers:{'Content-Type':'application/json'}, body:JSON.stringify({phone:'13800138001'}) });
  const h = { Authorization: 'Bearer ' + login.data.token };

  for (const date of ['2026-05-11', '2026-05-08', '2026-05-06']) {
    const res = await req({ hostname:'localhost', port:3000, path:`/api/admin/attendance-overview?date=${date}&pageSize=3`, method:'GET', headers:h });
    const list = res.data?.list || [];
    console.log(`\n=== ${date} ===`);
    list.forEach(u => {
      console.log(`  ${u.name}: clockIn=${JSON.stringify(u.clockIn)} clockOut=${JSON.stringify(u.clockOut)}`);
    });
  }
})();
