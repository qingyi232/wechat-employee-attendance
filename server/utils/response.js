function success(res, data = null, message = '操作成功') {
  return res.json({ code: 0, message, data });
}

function fail(res, message = '操作失败', code = -1, statusCode = 400) {
  return res.status(statusCode).json({ code, message, data: null });
}

function paginate(res, { list, total, page, pageSize }) {
  return res.json({
    code: 0,
    message: '查询成功',
    data: {
      list,
      pagination: {
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        totalPages: Math.ceil(total / pageSize)
      }
    }
  });
}

const ErrorCode = {
  PARAM_INVALID: 40001,
  TOKEN_EXPIRED: 40101,
  TOKEN_INVALID: 40102,
  FORBIDDEN: 40301,
  NOT_FOUND: 40401,
  CONFLICT: 40901,
  SERVER_ERROR: 50001
};

module.exports = { success, fail, paginate, ErrorCode };
