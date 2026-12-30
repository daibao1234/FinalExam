class AppError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const badRequest = (code, message) => new AppError(400, code, message);
const unauthorized = (code = 'UNAUTHORIZED', message = 'Vui lòng đăng nhập để tiếp tục.') =>
  new AppError(401, code, message);
const forbidden = (code = 'FORBIDDEN', message = 'Bạn không có quyền thực hiện thao tác này.') =>
  new AppError(403, code, message);
const notFound = (code = 'NOT_FOUND', message = 'Không tìm thấy dữ liệu yêu cầu.') =>
  new AppError(404, code, message);
const conflict = (code = 'CONFLICT', message = 'Dữ liệu bị xung đột với trạng thái hiện tại.') =>
  new AppError(409, code, message);

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  AppError,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  asyncHandler,
};
