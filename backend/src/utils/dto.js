function toUserDTO(user) {
  if (!user) return null;
  const obj = typeof user.toObject === 'function' ? user.toObject() : user;
  return {
    _id: obj._id,
    name: obj.name,
    email: obj.email,
    role: obj.role,
    phone: obj.phone || '',
    companyName: obj.companyName || '',
    isActive: obj.isActive,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

function sendSuccess(res, data, statusCode = 200) {
  return res.status(statusCode).json({ data });
}

function sendNoContent(res) {
  return res.status(204).send();
}

module.exports = { toUserDTO, sendSuccess, sendNoContent };
