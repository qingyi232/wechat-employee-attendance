const schedule = require('node-schedule');
const { User, AttendanceRule, Holiday, AttendanceRecord } = require('../models');
const { Op } = require('sequelize');
const moment = require('moment');
const axios = require('axios');

async function sendClockInReminder() {
  try {
    const tomorrow = moment().add(1, 'day').format('YYYY-MM-DD');
    const dayOfWeek = moment(tomorrow).day();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    const holiday = await Holiday.findOne({ where: { date: tomorrow } });
    if (holiday && holiday.type === 'holiday') {
      console.log(`[Scheduler] ${tomorrow} 是节假日(${holiday.name})，不发提醒`);
      return;
    }
    if (isWeekend && (!holiday || holiday.type !== 'workday')) {
      console.log(`[Scheduler] ${tomorrow} 是周末且非补班日，不发提醒`);
      return;
    }

    const rule = await AttendanceRule.findOne({ where: { is_active: 1 } });
    const clockInTime = rule ? rule.clock_in_time : '09:00:00';

    const users = await User.findAll({ where: { status: 1 }, attributes: ['id', 'openid', 'name'] });

    console.log(`[Scheduler] 向 ${users.length} 位员工发送明日打卡提醒 (${tomorrow} ${clockInTime})`);

    for (const user of users) {
      if (!user.openid || user.openid.startsWith('dev_') || user.openid.startsWith('admin_') || user.openid.startsWith('employee_')) {
        continue;
      }

      try {
        await axios.post('https://api.weixin.qq.com/cgi-bin/message/subscribe/send', {
          touser: user.openid,
          template_id: process.env.WX_REMIND_TEMPLATE_ID || '',
          data: {
            thing1: { value: '明日打卡提醒' },
            time2: { value: `${tomorrow} ${clockInTime.substring(0, 5)}` },
            thing3: { value: `${user.name}，请明天准时打卡` }
          }
        });
      } catch (err) {
        console.warn(`[Scheduler] 提醒发送失败 (${user.name}):`, err.message);
      }
    }

    console.log('[Scheduler] 打卡提醒发送完成');
  } catch (err) {
    console.error('[Scheduler] 定时任务异常:', err);
  }
}

async function sendClockOutReminder() {
  try {
    const today = moment().format('YYYY-MM-DD');
    const rule = await AttendanceRule.findOne({ where: { is_active: 1 } });
    const clockOutTime = rule ? rule.clock_out_time : '18:00:00';

    const users = await User.findAll({ where: { status: 1 }, attributes: ['id', 'name'] });
    const records = await AttendanceRecord.findAll({
      where: { date: today, type: 'clock_in' },
      attributes: ['user_id']
    });
    const clockedInUserIds = new Set(records.map(r => r.user_id));

    const notClockedOut = [];
    for (const user of users) {
      if (clockedInUserIds.has(user.id)) {
        const outRecord = await AttendanceRecord.findOne({
          where: { user_id: user.id, date: today, type: 'clock_out' }
        });
        if (!outRecord) notClockedOut.push(user);
      }
    }

    console.log(`[Scheduler] ${notClockedOut.length} 位员工今日已上班打卡但未下班打卡`);
  } catch (err) {
    console.error('[Scheduler] 下班提醒任务异常:', err);
  }
}

function initScheduler() {
  schedule.scheduleJob('0 0 20 * * *', () => {
    console.log('[Scheduler] 触发明日打卡提醒（每晚20:00）');
    sendClockInReminder();
  });

  schedule.scheduleJob('0 30 18 * * 1-5', () => {
    console.log('[Scheduler] 触发下班打卡提醒（工作日18:30）');
    sendClockOutReminder();
  });

  console.log('[Scheduler] 定时任务已初始化 - 打卡提醒(20:00) + 下班提醒(18:30)');
}

module.exports = { initScheduler, sendClockInReminder, sendClockOutReminder };
