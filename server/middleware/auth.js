const jwt = require('jsonwebtoken');
const { fail, ErrorCode } = require('../utils/response');

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token;
  if (!token) {
    return fail(res, '未提供认证令牌', ErrorCode.TOKEN_INVALID, 401);
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return fail(res, '登录已过期，请重新登录', ErrorCode.TOKEN_EXPIRED, 401);
    }
    return fail(res, '无效的认证令牌', ErrorCode.TOKEN_INVALID, 401);
  }
}

function adminMiddleware(req, res, next) {
  if (req.user.role !== 'admin') {
    return fail(res, '仅管理员可操作', ErrorCode.FORBIDDEN, 403);
  }
  next();
}

module.exports = { authMiddleware, adminMiddleware };
