const mysql = require('mysql2/promise');
(async () => {
  const c = await mysql.createConnection({host:'localhost',user:'root',password:'root',database:'attendance_system',charset:'utf8mb4'});
  const [cols] = await c.query("SHOW FULL COLUMNS FROM users WHERE Field='name'");
  console.log('Column:', JSON.stringify(cols[0]));
  const [vars] = await c.query("SHOW VARIABLES LIKE 'character_set%'");
  vars.forEach(v => console.log(v.Variable_name + ' = ' + v.Value));
  const [r] = await c.query("SELECT id, name FROM users LIMIT 2");
  console.log('Data:', JSON.stringify(r));
  await c.end();
})();
