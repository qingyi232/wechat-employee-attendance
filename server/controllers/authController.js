const jwt = require('jsonwebtoken');
const axios = require('axios');
const { User, Department } = require('../models');
const { success, fail, ErrorCode } = require('../utils/response');

exports.login = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return fail(res, '缺少登录凭证code', ErrorCode.PARAM_INVALID);

    let openid;

    if (process.env.NODE_ENV === 'development') {
      openid = 'dev_openid_' + Date.now();
    } else {
      const wxRes = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
        params: {
          appid: process.env.WX_APPID,
          secret: process.env.WX_SECRET,
          js_code: code,
          grant_type: 'authorization_code'
        }
      });
      if (wxRes.data.errcode) {
        return fail(res, '微信登录失败: ' + wxRes.data.errmsg, ErrorCode.PARAM_INVALID);
      }
      openid = wxRes.data.openid;
    }

    let user = await User.findOne({
      where: { openid },
      include: [{ model: Department, as: 'department' }]
    });

    if (!user) {
      user = await User.create({
        openid,
        name: '新员工',
        role: 'employee'
      });
      user = await User.findByPk(user.id, {
        include: [{ model: Department, as: 'department' }]
      });
    }

    if (user.status === 0) {
      return fail(res, '账号已被禁用，请联系管理员', ErrorCode.FORBIDDEN, 403);
    }

    const token = jwt.sign(
      { id: user.id, openid: user.openid, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    return success(res, {
      token,
      userInfo: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        avatar: user.avatar,
        gender: user.gender,
        role: user.role,
        employeeNo: user.employee_no,
        department: user.department ? { id: user.department.id, name: user.department.name } : null
      }
    }, '登录成功');
  } catch (err) {
    console.error('[Auth] 登录失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.devLogin = async (req, res) => {
  try {
    const { userId, phone } = req.body;
    if (!userId && !phone) return fail(res, '缺少用户ID或手机号', ErrorCode.PARAM_INVALID);

    let user;
    if (phone) {
      user = await User.findOne({ where: { phone }, include: [{ model: Department, as: 'department' }] });
    } else {
      user = await User.findByPk(userId, { include: [{ model: Department, as: 'department' }] });
    }
    if (!user) return fail(res, '用户不存在', ErrorCode.NOT_FOUND, 404);

    const token = jwt.sign(
      { id: user.id, openid: user.openid, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    return success(res, {
      token,
      userInfo: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        avatar: user.avatar,
        gender: user.gender,
        role: user.role,
        employeeNo: user.employee_no,
        department: user.department ? { id: user.department.id, name: user.department.name } : null
      }
    }, '登录成功');
  } catch (err) {
    console.error('[Auth] 开发登录失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.getUserInfo = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [{ model: Department, as: 'department' }]
    });
    if (!user) return fail(res, '用户不存在', ErrorCode.NOT_FOUND, 404);

    return success(res, {
      id: user.id,
      name: user.name,
      phone: user.phone,
      avatar: user.avatar,
      gender: user.gender,
      role: user.role,
      employeeNo: user.employee_no,
      department: user.department ? { id: user.department.id, name: user.department.name } : null
    });
  } catch (err) {
    console.error('[Auth] 获取用户信息失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, avatar, gender } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return fail(res, '用户不存在', ErrorCode.NOT_FOUND, 404);

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (avatar) user.avatar = avatar;
    if (gender !== undefined) user.gender = gender;
    await user.save();

    return success(res, null, '更新成功');
  } catch (err) {
    console.error('[Auth] 更新资料失败:', err);
    return fail(res, '服务器内部错误', ErrorCode.SERVER_ERROR, 500);
  }
};
