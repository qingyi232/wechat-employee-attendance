const http = require('http');

function req(opts) {
  return new Promise((resolve, reject) => {
    const r = http.request(opts, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch(e) { resolve({ raw: d.substring(0, 200) }); } });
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
  const h = { Authorization: 'Bearer ' + token };

  const tests = [
    ['Dashboard stats', 'GET', '/api/admin/stats'],
    ['Employees list', 'GET', '/api/admin/employees?pageSize=3'],
    ['Attendance overview', 'GET', '/api/admin/attendance-overview?date=2026-05-08&pageSize=3'],
    ['Leave pending', 'GET', '/api/admin/leave/pending?pageSize=3'],
    ['Supplement pending', 'GET', '/api/admin/supplement/pending?pageSize=3'],
    ['Attendance points', 'GET', '/api/admin/attendance-points'],
    ['Attendance rule', 'GET', '/api/admin/attendance-rule'],
    ['Departments', 'GET', '/api/admin/departments'],
    ['Holidays', 'GET', '/api/admin/holidays?year=2026'],
    ['Export report', 'GET', '/api/admin/export-report?year=2026&month=05'],
  ];

  for (const [name, method, path] of tests) {
    try {
      const res = await req({ hostname: 'localhost', port: 3000, path, method, headers: h });
      const hasData = res.code === 0 && res.data !== null && res.data !== undefined;
      const dataInfo = hasData ? (Array.isArray(res.data) ? `array(${res.data.length})` : (res.data.list ? `list(${res.data.list.length})` : typeof res.data)) : 'null';
      console.log(`${hasData ? '✅' : '❌'} ${name}: code=${res.code} data=${dataInfo} ${res.raw ? 'RAW:'+res.raw.substring(0,50) : ''}`);
    } catch (e) {
      console.log(`❌ ${name}: ERROR ${e.message}`);
    }
  }
})();
