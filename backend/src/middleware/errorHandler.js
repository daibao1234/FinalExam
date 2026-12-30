const { env } = require('../config/env');

function mapDuplicateKeyError(err) {
  const keyPattern = err.keyPattern || {};
  const msg = err.message || '';

  if (
    msg.includes('unique_pending_request_per_contract') ||
    (keyPattern.contractId && msg.includes('contractrequests'))
  ) {
    return {
      statusCode: 409,
      code: 'PENDING_REQUEST_EXISTS',
      message: 'Hợp đồng này đã có một yêu cầu đang chờ duyệt.',
    };
  }
  if (keyPattern.email) {
    return {
      statusCode: 409,
      code: 'EMAIL_EXISTS',
      message: 'Email này đã được sử dụng.',
    };
  }
  if (keyPattern.taxCode) {
    return {
      statusCode: 409,
      code: 'TAX_CODE_EXISTS',
      message: 'Mã số thuế đối tác đã tồn tại.',
    };
  }
  if (keyPattern.contractCode) {
    return {
      statusCode: 409,
      code: 'CONTRACT_CODE_EXISTS',
      message: 'Mã hợp đồng đã tồn tại.',
    };
  }

  return {
    statusCode: 409,
    code: 'DUPLICATE_KEY',
    message: 'Dữ liệu bị trùng lặp với bản ghi đã có.',
  };
}

function notFoundHandler(req, res) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: `Không tìm thấy API ${req.method} ${req.originalUrl}`,
      },
    });
  }
  return res.status(404).send('404 - Không tìm thấy trang.');
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'Đã xảy ra lỗi hệ thống.';

  if (err.code === 11000) {
    const mapped = mapDuplicateKeyError(err);
    statusCode = mapped.statusCode;
    code = mapped.code;
    message = mapped.message;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(' ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Giá trị '${err.value}' không hợp lệ cho trường '${err.path}'.`;
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Body JSON không hợp lệ.';
  } else if (statusCode >= 500 && env.nodeEnv === 'production') {
    message = 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau.';
  }

  if (statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  return res.status(statusCode).json({
    error: { code, message },
  });
}

module.exports = { notFoundHandler, errorHandler };
