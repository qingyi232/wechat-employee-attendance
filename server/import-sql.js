const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function run() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'root',
    database: 'attendance_system',
    charset: 'utf8mb4',
    multipleStatements: true
  });

  const sql = fs.readFileSync(path.join(__dirname, 'database', 'init.sql'), 'utf8');
  const cleaned = sql.replace(/^CREATE DATABASE.*?\n/m, '').replace(/^USE.*?\n/m, '');

  await conn.query(cleaned);
  const [rows] = await conn.query('SELECT id, name, phone FROM users LIMIT 5');
  console.log('Imported! Sample data:');
  rows.forEach(r => console.log(`  id=${r.id} name=${r.name} phone=${r.phone}`));
  await conn.end();
}

run().catch(e => { console.error(e); process.exit(1); });
