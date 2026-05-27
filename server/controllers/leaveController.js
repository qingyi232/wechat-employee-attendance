const { LeaveApplication, User, Department } = require('../models');
const { success, fail, paginate, ErrorCode } = require('../utils/response');
const moment = require('moment');
const { Op } = require('sequelize');

const LEAVE_TYPE_MAP = {
  personal: '事假',
  sick: '病假',
  annual: '年假',
  marriage: '婚假',
  maternity: '产假',
  other: '其他'
};

exports.apply = async (req, res) => {
  try {
    const { type, startTime, endTime, duration, reason } = req.body;
    if (!type || !startTime || !endTime || !duration || !reason) {
      return fail(res, '请填写完整的请假信息', ErrorCode.PARAM_INVALID);
    }

    if (moment(endTime).isBefore(moment(startTime))) {
      return fail(res, '结束时间不能早于开始时间', ErrorCode.PARAM_INVALID);
    }

    const leave = await LeaveApplication.create({
      user_id: req.user.id,
      type, start_time: startTime, end_time: endTime,
      duration, reason
    });

    return success(res, { id: leave.id }, '请假申请已提交');
  } catch (err) {
    console.error('[Leave] 申请失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getMyList = async (req, res) => {
  try {
    const { status, page = 1, pageSize = 10 } = req.query;
    const where = { user_id: req.user.id };
    if (status) where.status = status;

    const { count, rows } = await LeaveApplication.findAndCountAll({
      where,
      include: [{ model: User, as: 'reviewer', attributes: ['id', 'name'] }],
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    const list = rows.map(r => ({
      id: r.id,
      type: r.type,
      typeName: LEAVE_TYPE_MAP[r.type] || r.type,
      startTime: moment(r.start_time).format('YYYY-MM-DD HH:mm'),
      endTime: moment(r.end_time).format('YYYY-MM-DD HH:mm'),
      duration: parseFloat(r.duration),
      reason: r.reason,
      status: r.status,
      reviewer: r.reviewer ? { id: r.reviewer.id, name: r.reviewer.name } : null,
      reviewComment: r.review_comment,
      reviewTime: r.review_time ? moment(r.review_time).format('YYYY-MM-DD HH:mm') : null,
      createdAt: moment(r.created_at).format('YYYY-MM-DD HH:mm')
    }));

    return paginate(res, { list, total: count, page, pageSize });
  } catch (err) {
    console.error('[Leave] 查询列表失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.cancel = async (req, res) => {
  try {
    const { id } = req.params;
    const leave = await LeaveApplication.findOne({
      where: { id, user_id: req.user.id }
    });
    if (!leave) return fail(res, '申请不存在', ErrorCode.NOT_FOUND, 404);
    if (leave.status !== 'pending') return fail(res, '只能撤销待审批的申请', ErrorCode.PARAM_INVALID);

    await leave.destroy();
    return success(res, null, '已撤销');
  } catch (err) {
    console.error('[Leave] 撤销失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.review = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, comment } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return fail(res, '审批状态无效', ErrorCode.PARAM_INVALID);
    }

    const leave = await LeaveApplication.findByPk(id);
    if (!leave) return fail(res, '申请不存在', ErrorCode.NOT_FOUND, 404);
    if (leave.status !== 'pending') return fail(res, '该申请已处理', ErrorCode.CONFLICT);

    leave.status = status;
    leave.reviewer_id = req.user.id;
    leave.review_comment = comment || '';
    leave.review_time = new Date();
    await leave.save();

    return success(res, null, status === 'approved' ? '已批准' : '已驳回');
  } catch (err) {
    console.error('[Leave] 审批失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getPendingList = async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const { count, rows } = await LeaveApplication.findAndCountAll({
      where: { status: 'pending' },
      include: [
        { model: User, as: 'applicant', attributes: ['id', 'name', 'avatar', 'employee_no'], include: [{ model: Department, as: 'department', attributes: ['name'] }] }
      ],
      order: [['created_at', 'ASC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    const list = rows.map(r => ({
      id: r.id,
      type: r.type,
      typeName: LEAVE_TYPE_MAP[r.type] || r.type,
      startTime: moment(r.start_time).format('YYYY-MM-DD HH:mm'),
      endTime: moment(r.end_time).format('YYYY-MM-DD HH:mm'),
      duration: parseFloat(r.duration),
      reason: r.reason,
      status: r.status,
      applicant: r.applicant ? {
        id: r.applicant.id, name: r.applicant.name,
        avatar: r.applicant.avatar, employeeNo: r.applicant.employee_no,
        department: r.applicant.department?.name || ''
      } : null,
      createdAt: moment(r.created_at).format('YYYY-MM-DD HH:mm')
    }));

    return paginate(res, { list, total: count, page, pageSize });
  } catch (err) {
    console.error('[Leave] 获取待审列表失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};
