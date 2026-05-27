const moment = require('moment');
const { Op } = require('sequelize');
const { AttendanceRecord, AttendancePoint, AttendanceRule, User, Holiday } = require('../models');
const { success, fail, ErrorCode } = require('../utils/response');
const { getDistance, isWeekend } = require('../utils/helpers');
const { cacheGet, cacheSet } = require('../config/redis');

exports.clockIn = async (req, res) => {
  try {
    const { latitude, longitude, address } = req.body;
    if (!latitude || !longitude) return fail(res, '无法获取定位信息', ErrorCode.PARAM_INVALID);

    const userId = req.user.id;
    const today = moment().format('YYYY-MM-DD');
    const now = moment();

    const existing = await AttendanceRecord.findOne({
      where: { user_id: userId, date: today, type: 'clock_in' }
    });
    if (existing) return fail(res, '今日已打过上班卡', ErrorCode.CONFLICT);

    const points = await AttendancePoint.findAll({ where: { status: 1 } });
    let matchedPoint = null;
    for (const p of points) {
      const dist = getDistance(latitude, longitude, parseFloat(p.latitude), parseFloat(p.longitude));
      if (dist <= p.radius) {
        matchedPoint = p;
        break;
      }
    }

    const rule = await AttendanceRule.findOne({ where: { is_active: 1 } });
    const clockInTime = moment(today + ' ' + (rule?.clock_in_time || '09:00:00'));
    let status = 'normal';
    if (now.isAfter(clockInTime.clone().add(rule?.late_threshold || 30, 'minutes'))) {
      status = 'late';
    } else if (now.isAfter(clockInTime)) {
      status = 'late';
    }
    if (!matchedPoint) status = 'outside';

    const record = await AttendanceRecord.create({
      user_id: userId,
      type: 'clock_in',
      clock_time: now.toDate(),
      latitude, longitude,
      address: address || '',
      attendance_point_id: matchedPoint?.id || null,
      status,
      date: today
    });

    return success(res, {
      id: record.id,
      clockTime: moment(record.clock_time).format('HH:mm:ss'),
      status,
      pointName: matchedPoint?.name || '范围外打卡'
    }, status === 'normal' ? '打卡成功' : (status === 'late' ? '打卡成功（迟到）' : '打卡成功（不在考勤范围内）'));
  } catch (err) {
    console.error('[Attendance] 打卡失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.clockOut = async (req, res) => {
  try {
    const { latitude, longitude, address } = req.body;
    if (!latitude || !longitude) return fail(res, '无法获取定位信息', ErrorCode.PARAM_INVALID);

    const userId = req.user.id;
    const today = moment().format('YYYY-MM-DD');
    const now = moment();

    const existing = await AttendanceRecord.findOne({
      where: { user_id: userId, date: today, type: 'clock_out' },
      order: [['id', 'DESC']]
    });

    const points = await AttendancePoint.findAll({ where: { status: 1 } });
    let matchedPoint = null;
    for (const p of points) {
      const dist = getDistance(latitude, longitude, parseFloat(p.latitude), parseFloat(p.longitude));
      if (dist <= p.radius) {
        matchedPoint = p;
        break;
      }
    }

    const rule = await AttendanceRule.findOne({ where: { is_active: 1 } });
    const clockOutTime = moment(today + ' ' + (rule?.clock_out_time || '18:00:00'));
    let status = 'normal';
    if (now.isBefore(clockOutTime.clone().subtract(rule?.early_threshold || 30, 'minutes'))) {
      status = 'early';
    } else if (now.isBefore(clockOutTime)) {
      status = 'early';
    }
    if (!matchedPoint) status = 'outside';

    if (existing) {
      existing.clock_time = now.toDate();
      existing.latitude = latitude;
      existing.longitude = longitude;
      existing.address = address || '';
      existing.attendance_point_id = matchedPoint?.id || null;
      existing.status = status;
      await existing.save();

      return success(res, {
        id: existing.id,
        clockTime: now.format('HH:mm:ss'),
        status,
        pointName: matchedPoint?.name || '范围外打卡'
      }, '下班卡已更新');
    }

    const record = await AttendanceRecord.create({
      user_id: userId,
      type: 'clock_out',
      clock_time: now.toDate(),
      latitude, longitude,
      address: address || '',
      attendance_point_id: matchedPoint?.id || null,
      status,
      date: today
    });

    return success(res, {
      id: record.id,
      clockTime: now.format('HH:mm:ss'),
      status,
      pointName: matchedPoint?.name || '范围外打卡'
    }, status === 'normal' ? '下班打卡成功' : (status === 'early' ? '打卡成功（早退）' : '打卡成功（不在考勤范围内）'));
  } catch (err) {
    console.error('[Attendance] 下班打卡失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getTodayStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const today = moment().format('YYYY-MM-DD');

    const records = await AttendanceRecord.findAll({
      where: { user_id: userId, date: today },
      order: [['type', 'ASC']]
    });

    const rule = await AttendanceRule.findOne({ where: { is_active: 1 } });

    const clockIn = records.find(r => r.type === 'clock_in');
    const clockOut = records.find(r => r.type === 'clock_out');

    const holiday = await Holiday.findOne({ where: { date: today } });
    const weekend = isWeekend(today);

    let dayType = 'workday';
    if (holiday) {
      dayType = holiday.type;
    } else if (weekend) {
      dayType = 'holiday';
    }

    return success(res, {
      date: today,
      dayType,
      holidayName: holiday?.name || null,
      rule: rule ? { clockInTime: rule.clock_in_time, clockOutTime: rule.clock_out_time } : null,
      clockIn: clockIn ? {
        time: moment(clockIn.clock_time).format('HH:mm:ss'),
        status: clockIn.status,
        address: clockIn.address
      } : null,
      clockOut: clockOut ? {
        time: moment(clockOut.clock_time).format('HH:mm:ss'),
        status: clockOut.status,
        address: clockOut.address
      } : null
    });
  } catch (err) {
    console.error('[Attendance] 获取今日状态失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getRecords = async (req, res) => {
  try {
    const userId = req.user.id;
    const { year, month, page = 1, pageSize = 20 } = req.query;

    const where = { user_id: userId };
    if (year && month) {
      const start = moment(`${year}-${month}`, 'YYYY-MM').startOf('month').format('YYYY-MM-DD');
      const end = moment(`${year}-${month}`, 'YYYY-MM').endOf('month').format('YYYY-MM-DD');
      where.date = { [Op.between]: [start, end] };
    }

    const { count, rows } = await AttendanceRecord.findAndCountAll({
      where,
      order: [['date', 'DESC'], ['type', 'ASC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    const list = rows.map(r => ({
      id: r.id,
      type: r.type,
      clockTime: moment(r.clock_time).format('HH:mm:ss'),
      date: r.date,
      status: r.status,
      address: r.address
    }));

    return success(res, {
      list,
      pagination: { total: count, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (err) {
    console.error('[Attendance] 查询记录失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getCalendar = async (req, res) => {
  try {
    const userId = req.user.id;
    const { year, month } = req.query;
    if (!year || !month) return fail(res, '缺少年月参数', ErrorCode.PARAM_INVALID);

    const start = moment(`${year}-${month}`, 'YYYY-MM').startOf('month').format('YYYY-MM-DD');
    const end = moment(`${year}-${month}`, 'YYYY-MM').endOf('month').format('YYYY-MM-DD');

    const records = await AttendanceRecord.findAll({
      where: { user_id: userId, date: { [Op.between]: [start, end] } },
      order: [['date', 'ASC'], ['type', 'ASC']]
    });

    const holidays = await Holiday.findAll({
      where: { date: { [Op.between]: [start, end] } }
    });
    const holidayMap = {};
    holidays.forEach(h => { holidayMap[h.date] = { name: h.name, type: h.type }; });

    const dateMap = {};
    records.forEach(r => {
      if (!dateMap[r.date]) dateMap[r.date] = {};
      dateMap[r.date][r.type] = {
        time: moment(r.clock_time).format('HH:mm'),
        status: r.status
      };
    });

    const daysInMonth = moment(`${year}-${month}`, 'YYYY-MM').daysInMonth();
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = moment(`${year}-${month}-${d}`, 'YYYY-MM-D').format('YYYY-MM-DD');
      const dayOfWeek = moment(dateStr).day();
      const isWkend = dayOfWeek === 0 || dayOfWeek === 6;
      const hol = holidayMap[dateStr];

      let dayType = 'workday';
      if (hol) {
        dayType = hol.type;
      } else if (isWkend) {
        dayType = 'rest';
      }

      days.push({
        date: dateStr,
        day: d,
        dayOfWeek,
        dayType,
        holidayName: hol?.name || null,
        clockIn: dateMap[dateStr]?.clock_in || null,
        clockOut: dateMap[dateStr]?.clock_out || null
      });
    }

    let normalDays = 0, lateDays = 0, earlyDays = 0, absentDays = 0;
    days.forEach(day => {
      if (day.dayType !== 'workday') return;
      if (moment(day.date).isAfter(moment(), 'day')) return;
      if (day.clockIn?.status === 'late') lateDays++;
      if (day.clockOut?.status === 'early') earlyDays++;
      if (!day.clockIn && !day.clockOut) absentDays++;
      if (day.clockIn?.status === 'normal' && day.clockOut?.status === 'normal') normalDays++;
    });

    return success(res, {
      year: parseInt(year),
      month: parseInt(month),
      days,
      summary: { normalDays, lateDays, earlyDays, absentDays }
    });
  } catch (err) {
    console.error('[Attendance] 获取日历失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getRanking = async (req, res) => {
  try {
    const { year, month } = req.query;
    const targetYear = year || moment().format('YYYY');
    const targetMonth = month || moment().format('MM');
    const cacheKey = `ranking:${targetYear}:${targetMonth}`;

    const cached = await cacheGet(cacheKey);
    if (cached) return success(res, cached);

    const start = moment(`${targetYear}-${targetMonth}`, 'YYYY-MM').startOf('month').format('YYYY-MM-DD');
    const end = moment(`${targetYear}-${targetMonth}`, 'YYYY-MM').endOf('month').format('YYYY-MM-DD');

    const users = await User.findAll({
      where: { status: 1, role: 'employee' },
      attributes: ['id', 'name', 'avatar', 'employee_no']
    });

    const holidays = await Holiday.findAll({
      where: { date: { [Op.between]: [start, end] } }
    });
    const holidayDates = new Set(holidays.filter(h => h.type === 'holiday').map(h => h.date));
    const workdayDates = new Set(holidays.filter(h => h.type === 'workday').map(h => h.date));

    const daysInMonth = moment(`${targetYear}-${targetMonth}`, 'YYYY-MM').daysInMonth();
    let totalWorkdays = 0;
    const todayStr = moment().format('YYYY-MM-DD');
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = moment(`${targetYear}-${targetMonth}-${d}`, 'YYYY-MM-D').format('YYYY-MM-DD');
      if (moment(dateStr).isAfter(todayStr, 'day')) continue;
      const dayOfWeek = moment(dateStr).day();
      const isWkend = dayOfWeek === 0 || dayOfWeek === 6;
      if (holidayDates.has(dateStr)) continue;
      if (workdayDates.has(dateStr) || !isWkend) totalWorkdays++;
    }

    const ranking = [];
    for (const user of users) {
      const records = await AttendanceRecord.findAll({
        where: { user_id: user.id, date: { [Op.between]: [start, end] }, type: 'clock_in' }
      });
      const normalCount = records.filter(r => r.status === 'normal').length;
      const rate = totalWorkdays > 0 ? Math.round((normalCount / totalWorkdays) * 100) : 0;

      ranking.push({
        userId: user.id,
        name: user.name,
        avatar: user.avatar,
        employeeNo: user.employee_no,
        normalCount,
        totalWorkdays,
        punctualRate: rate
      });
    }

    ranking.sort((a, b) => b.punctualRate - a.punctualRate);
    ranking.forEach((item, index) => { item.rank = index + 1; });

    await cacheSet(cacheKey, ranking, 1800);

    return success(res, ranking);
  } catch (err) {
    console.error('[Attendance] 获取排行榜失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};
