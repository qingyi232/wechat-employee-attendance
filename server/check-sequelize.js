require('dotenv').config();
const sequelize = require('./config/database');
const { User } = require('./models');

(async () => {
  await sequelize.authenticate();
  const [vars] = await sequelize.query("SHOW VARIABLES LIKE 'character_set_connection'");
  console.log('Sequelize connection charset:', JSON.stringify(vars));

  const users = await User.findAll({ limit: 3, raw: true, attributes: ['id', 'name'] });
  console.log('Users via Sequelize:', JSON.stringify(users));

  const [raw] = await sequelize.query("SELECT id, name FROM users LIMIT 3");
  console.log('Users via raw query:', JSON.stringify(raw));

  await sequelize.close();
})();
