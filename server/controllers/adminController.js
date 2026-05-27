const { User, Department, AttendancePoint, AttendanceRule, AttendanceRecord, Holiday, LeaveApplication, SupplementApplication } = require('../models');
const { success, fail, paginate, ErrorCode } = require('../utils/response');
const { cacheDel } = require('../config/redis');
const { Op } = require('sequelize');
const moment = require('moment');
const ExcelJS = require('exceljs');

exports.getEmployees = async (req, res) => {
  try {
    const { keyword, departmentId, page = 1, pageSize = 10 } = req.query;
    const where = {};
    if (keyword) {
      where[Op.or] = [
        { name: { [Op.like]: `%${keyword}%` } },
        { phone: { [Op.like]: `%${keyword}%` } },
        { employee_no: { [Op.like]: `%${keyword}%` } }
      ];
    }
    if (departmentId) where.department_id = departmentId;

    const { count, rows } = await User.findAndCountAll({
      where,
      include: [{ model: Department, as: 'department', attributes: ['id', 'name'] }],
      order: [['id', 'ASC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    const list = rows.map(u => ({
      id: u.id, name: u.name, phone: u.phone, avatar: u.avatar,
      gender: u.gender, role: u.role, status: u.status,
      employeeNo: u.employee_no,
      department: u.department ? { id: u.department.id, name: u.department.name } : null,
      createdAt: moment(u.created_at).format('YYYY-MM-DD HH:mm')
    }));

    return paginate(res, { list, total: count, page, pageSize });
  } catch (err) {
    console.error('[Admin] 获取员工列表失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, departmentId, role, status, employeeNo } = req.body;
    const user = await User.findByPk(id);
    if (!user) return fail(res, '员工不存在', ErrorCode.NOT_FOUND, 404);

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (departmentId !== undefined) user.department_id = departmentId;
    if (role) user.role = role;
    if (status !== undefined) user.status = status;
    if (employeeNo !== undefined) user.employee_no = employeeNo;
    await user.save();

    return success(res, null, '更新成功');
  } catch (err) {
    console.error('[Admin] 更新员工失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getDepartments = async (req, res) => {
  try {
    const depts = await Department.findAll({ order: [['id', 'ASC']] });
    return success(res, depts.map(d => ({ id: d.id, name: d.name, description: d.description })));
  } catch (err) {
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.createDepartment = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return fail(res, '部门名称不能为空', ErrorCode.PARAM_INVALID);
    const dept = await Department.create({ name, description: description || '' });
    return success(res, { id: dept.id }, '创建成功');
  } catch (err) {
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getAttendancePoints = async (req, res) => {
  try {
    const points = await AttendancePoint.findAll({ order: [['id', 'ASC']] });
    return success(res, points.map(p => ({
      id: p.id, name: p.name, address: p.address,
      latitude: parseFloat(p.latitude), longitude: parseFloat(p.longitude),
      radius: p.radius, status: p.status
    })));
  } catch (err) {
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.saveAttendancePoint = async (req, res) => {
  try {
    const { id, name, address, latitude, longitude, radius, status } = req.body;
    if (!name || !address || !latitude || !longitude) {
      return fail(res, '请填写完整的考勤点信息', ErrorCode.PARAM_INVALID);
    }
    if (id) {
      const point = await AttendancePoint.findByPk(id);
      if (!point) return fail(res, '考勤点不存在', ErrorCode.NOT_FOUND, 404);
      Object.assign(point, { name, address, latitude, longitude, radius: radius || 200, status: status ?? 1 });
      await point.save();
      return success(res, null, '更新成功');
    }
    const point = await AttendancePoint.create({ name, address, latitude, longitude, radius: radius || 200 });
    return success(res, { id: point.id }, '创建成功');
  } catch (err) {
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getAttendanceRule = async (req, res) => {
  try {
    const rule = await AttendanceRule.findOne({ where: { is_active: 1 } });
    if (!rule) return success(res, null);
    return success(res, {
      id: rule.id,
      clockInTime: rule.clock_in_time,
      clockOutTime: rule.clock_out_time,
      lateThreshold: rule.late_threshold,
      earlyThreshold: rule.early_threshold
    });
  } catch (err) {
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.updateAttendanceRule = async (req, res) => {
  try {
    const { clockInTime, clockOutTime, lateThreshold, earlyThreshold } = req.body;
    let rule = await AttendanceRule.findOne({ where: { is_active: 1 } });
    if (!rule) {
      rule = await AttendanceRule.create({
        clock_in_time: clockInTime, clock_out_time: clockOutTime,
        late_threshold: lateThreshold || 30, early_threshold: earlyThreshold || 30
      });
    } else {
      if (clockInTime) rule.clock_in_time = clockInTime;
      if (clockOutTime) rule.clock_out_time = clockOutTime;
      if (lateThreshold !== undefined) rule.late_threshold = lateThreshold;
      if (earlyThreshold !== undefined) rule.early_threshold = earlyThreshold;
      await rule.save();
    }
    return success(res, null, '规则更新成功');
  } catch (err) {
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getAttendanceOverview = async (req, res) => {
  try {
    const { date, departmentId, page = 1, pageSize = 20 } = req.query;
    const targetDate = date || moment().format('YYYY-MM-DD');

    const userWhere = { status: 1 };
    if (departmentId) userWhere.department_id = departmentId;

    const users = await User.findAll({
      where: userWhere,
      include: [{ model: Department, as: 'department', attributes: ['name'] }],
      order: [['id', 'ASC']]
    });

    const records = await AttendanceRecord.findAll({
      where: { date: targetDate, user_id: { [Op.in]: users.map(u => u.id) } }
    });
    const recordMap = {};
    records.forEach(r => {
      if (!recordMap[r.user_id]) recordMap[r.user_id] = {};
      recordMap[r.user_id][r.type] = {
        time: moment(r.clock_time).format('HH:mm:ss'),
        status: r.status
      };
    });

    const total = users.length;
    const start = (parseInt(page) - 1) * parseInt(pageSize);
    const paged = users.slice(start, start + parseInt(pageSize));

    const list = paged.map(u => ({
      id: u.id, name: u.name, employeeNo: u.employee_no,
      department: u.department?.name || '',
      clockIn: recordMap[u.id]?.clock_in || null,
      clockOut: recordMap[u.id]?.clock_out || null
    }));

    return paginate(res, { list, total, page, pageSize });
  } catch (err) {
    console.error('[Admin] 获取考勤总览失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.exportReport = async (req, res) => {
  try {
    const { year, month } = req.query;
    if (!year || !month) return fail(res, '缺少年月参数', ErrorCode.PARAM_INVALID);

    const start = moment(`${year}-${month}`, 'YYYY-MM').startOf('month').format('YYYY-MM-DD');
    const end = moment(`${year}-${month}`, 'YYYY-MM').endOf('month').format('YYYY-MM-DD');

    const users = await User.findAll({
      where: { status: 1 },
      include: [{ model: Department, as: 'department', attributes: ['name'] }]
    });

    const records = await AttendanceRecord.findAll({
      where: { date: { [Op.between]: [start, end] } }
    });

    const userRecords = {};
    records.forEach(r => {
      if (!userRecords[r.user_id]) userRecords[r.user_id] = { normal: 0, late: 0, early: 0, absent: 0 };
      if (r.type === 'clock_in') {
        if (r.status === 'normal') userRecords[r.user_id].normal++;
        else if (r.status === 'late') userRecords[r.user_id].late++;
      }
      if (r.type === 'clock_out' && r.status === 'early') {
        userRecords[r.user_id].early++;
      }
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('考勤报表');
    sheet.columns = [
      { header: '工号', key: 'no', width: 12 },
      { header: '姓名', key: 'name', width: 15 },
      { header: '部门', key: 'dept', width: 15 },
      { header: '正常天数', key: 'normal', width: 12 },
      { header: '迟到天数', key: 'late', width: 12 },
      { header: '早退天数', key: 'early', width: 12 },
      { header: '准时率', key: 'rate', width: 12 }
    ];

    users.forEach(u => {
      const r = userRecords[u.id] || { normal: 0, late: 0, early: 0 };
      const total = r.normal + r.late;
      sheet.addRow({
        no: u.employee_no, name: u.name,
        dept: u.department?.name || '',
        normal: r.normal, late: r.late, early: r.early,
        rate: total > 0 ? `${Math.round((r.normal / total) * 100)}%` : '0%'
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=attendance_${year}_${month}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('[Admin] 导出报表失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getHolidays = async (req, res) => {
  try {
    const { year } = req.query;
    const where = {};
    if (year) where.year = year;
    const list = await Holiday.findAll({ where, order: [['date', 'ASC']] });
    return success(res, list.map(h => ({
      id: h.id, date: h.date, name: h.name, type: h.type, year: h.year
    })));
  } catch (err) {
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.saveHoliday = async (req, res) => {
  try {
    const { date, name, type } = req.body;
    if (!date || !name || !type) return fail(res, '请填写完整信息', ErrorCode.PARAM_INVALID);
    const year = moment(date).year();

    const existing = await Holiday.findOne({ where: { date } });
    if (existing) {
      existing.name = name;
      existing.type = type;
      await existing.save();
    } else {
      await Holiday.create({ date, name, type, year });
    }
    return success(res, null, '保存成功');
  } catch (err) {
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.deleteHoliday = async (req, res) => {
  try {
    const { id } = req.params;
    await Holiday.destroy({ where: { id } });
    return success(res, null, '删除成功');
  } catch (err) {
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getStats = async (req, res) => {
  try {
    const today = moment().format('YYYY-MM-DD');
    const totalEmployees = await User.count({ where: { status: 1, role: 'employee' } });
    const todayClockIn = await AttendanceRecord.count({ where: { date: today, type: 'clock_in' } });
    const todayLate = await AttendanceRecord.count({ where: { date: today, type: 'clock_in', status: 'late' } });
    const pendingLeave = await LeaveApplication.count({ where: { status: 'pending' } });
    const pendingSupplement = await SupplementApplication.count({ where: { status: 'pending' } });

    return success(res, {
      totalEmployees,
      todayClockIn,
      todayNotClockIn: totalEmployees - todayClockIn,
      todayLate,
      pendingLeave,
      pendingSupplement
    });
  } catch (err) {
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};
