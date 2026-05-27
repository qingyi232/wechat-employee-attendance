require('dotenv').config();
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { sequelize } = require('./models');

const app = express();
const PORT = process.env.PORT || 3000;

const path = require('path');

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/admin', express.static(path.join(__dirname, 'public', 'admin')));
app.use('/api', routes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error('[Server] 未捕获异常:', err);
  res.status(500).json({ code: 50001, message: '服务器内部错误', data: null });
});

async function start() {
  try {
    await sequelize.authenticate();
    console.log('[DB] 数据库连接成功');
    await sequelize.sync({ alter: false });
    console.log('[DB] 模型同步完成');
  } catch (err) {
    console.error('[DB] 数据库连接失败:', err.message);
  }

  try {
    const { getRedisClient } = require('./config/redis');
    await getRedisClient();
  } catch (err) {
    console.warn('[Redis] 连接失败，将不使用缓存:', err.message);
  }

  try {
    const { initScheduler } = require('./services/scheduler');
    initScheduler();
  } catch (err) {
    console.warn('[Scheduler] 定时任务初始化失败:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`[Server] 考勤系统后端已启动: http://localhost:${PORT}`);
    console.log(`[Server] 健康检查: http://localhost:${PORT}/health`);
  });
}

start();
