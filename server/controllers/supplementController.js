const { SupplementApplication, AttendanceRecord, User, Department } = require('../models');
const { success, fail, paginate, ErrorCode } = require('../utils/response');
const moment = require('moment');

exports.apply = async (req, res) => {
  try {
    const { targetDate, type, targetTime, reason } = req.body;
    if (!targetDate || !type || !targetTime || !reason) {
      return fail(res, '请填写完整的补卡信息', ErrorCode.PARAM_INVALID);
    }

    const existing = await SupplementApplication.findOne({
      where: { user_id: req.user.id, target_date: targetDate, type, status: 'pending' }
    });
    if (existing) return fail(res, '该日期已有待审批的补卡申请', ErrorCode.CONFLICT);

    const supp = await SupplementApplication.create({
      user_id: req.user.id,
      target_date: targetDate, type, target_time: targetTime, reason
    });

    return success(res, { id: supp.id }, '补卡申请已提交');
  } catch (err) {
    console.error('[Supplement] 申请失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getMyList = async (req, res) => {
  try {
    const { status, page = 1, pageSize = 10 } = req.query;
    const where = { user_id: req.user.id };
    if (status) where.status = status;

    const { count, rows } = await SupplementApplication.findAndCountAll({
      where,
      include: [{ model: User, as: 'reviewer', attributes: ['id', 'name'] }],
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    const list = rows.map(r => ({
      id: r.id,
      targetDate: r.target_date,
      type: r.type,
      typeName: r.type === 'clock_in' ? '上班补卡' : '下班补卡',
      targetTime: r.target_time,
      reason: r.reason,
      status: r.status,
      reviewer: r.reviewer ? { id: r.reviewer.id, name: r.reviewer.name } : null,
      reviewComment: r.review_comment,
      reviewTime: r.review_time ? moment(r.review_time).format('YYYY-MM-DD HH:mm') : null,
      createdAt: moment(r.created_at).format('YYYY-MM-DD HH:mm')
    }));

    return paginate(res, { list, total: count, page, pageSize });
  } catch (err) {
    console.error('[Supplement] 查询列表失败:', err);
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

    const supp = await SupplementApplication.findByPk(id);
    if (!supp) return fail(res, '申请不存在', ErrorCode.NOT_FOUND, 404);
    if (supp.status !== 'pending') return fail(res, '该申请已处理', ErrorCode.CONFLICT);

    supp.status = status;
    supp.reviewer_id = req.user.id;
    supp.review_comment = comment || '';
    supp.review_time = new Date();
    await supp.save();

    if (status === 'approved') {
      await AttendanceRecord.create({
        user_id: supp.user_id,
        type: supp.type,
        clock_time: moment(`${supp.target_date} ${supp.target_time}`).toDate(),
        status: 'normal',
        remark: '补卡',
        date: supp.target_date
      });
    }

    return success(res, null, status === 'approved' ? '已批准并补录打卡' : '已驳回');
  } catch (err) {
    console.error('[Supplement] 审批失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getPendingList = async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const { count, rows } = await SupplementApplication.findAndCountAll({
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
      targetDate: r.target_date,
      type: r.type,
      typeName: r.type === 'clock_in' ? '上班补卡' : '下班补卡',
      targetTime: r.target_time,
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
    console.error('[Supplement] 获取待审列表失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};
