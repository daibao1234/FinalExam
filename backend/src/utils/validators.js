const mongoose = require('mongoose');
const { badRequest } = require('./errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function assertValidObjectId(id, label = 'ID') {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw badRequest('INVALID_ID', `${label} không đúng định dạng ObjectId.`);
  }
}

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

function isValidPhone(phone) {
  if (typeof phone !== 'string') return false;
  const cleaned = phone.trim().replace(/[\s\-().]/g, '');
  return /^\+?[0-9]{9,15}$/.test(cleaned);
}

function isValidHttpUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function parseDate(value, label = 'Ngày') {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw badRequest('INVALID_DATE', `${label} không hợp lệ.`);
  }
  return date;
}

function requireNonEmptyString(value, fieldLabel, code = 'VALIDATION_ERROR') {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw badRequest(code, `${fieldLabel} là bắt buộc.`);
  }
  return value.trim();
}

function parsePagination(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  assertValidObjectId,
  isValidEmail,
  isValidPhone,
  isValidHttpUrl,
  parseDate,
  requireNonEmptyString,
  parsePagination,
  escapeRegex,
};
