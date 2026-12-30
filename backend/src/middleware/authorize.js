const { forbidden, unauthorized } = require('../utils/errors');

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        forbidden('ROLE_FORBIDDEN', 'Vai trò của bạn không có quyền thực hiện thao tác này.')
      );
    }
    return next();
  };
}

module.exports = { authorize };
