export const COLORS = {
  bg: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceSubtle: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  text: '#0F172A',
  textMuted: '#64748B',
  textSoft: '#94A3B8',
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primarySoft: '#EFF6FF',
  success: '#059669',
  successSoft: '#ECFDF5',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  orange: '#EA580C',
  orangeSoft: '#FFF7ED',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  navy: '#0F172A',
};

export const STATUS_META = {
  DRAFT: { label: 'Bản nháp', bg: '#F1F5F9', color: '#475569' },
  PENDING_APPROVAL: { label: 'Chờ duyệt', bg: '#FFFBEB', color: '#B45309' },
  ACTIVE: { label: 'Hiệu lực', bg: '#ECFDF5', color: '#047857' },
  EXPIRING_SOON: { label: 'Sắp hết hạn', bg: '#FFF7ED', color: '#C2410C' },
  EXPIRED: { label: 'Hết hạn', bg: '#FEF2F2', color: '#B91C1C' },
  TERMINATED: { label: 'Đã thanh lý', bg: '#E2E8F0', color: '#334155' },
  PENDING: { label: 'Chờ duyệt', bg: '#FFFBEB', color: '#B45309' },
  APPROVED: { label: 'Đã duyệt', bg: '#ECFDF5', color: '#047857' },
  REJECTED: { label: 'Từ chối', bg: '#FEF2F2', color: '#B91C1C' },
  IN_PROGRESS: { label: 'Đang làm', bg: '#EFF6FF', color: '#1D4ED8' },
  SUBMITTED: { label: 'Chờ khách XN', bg: '#F3E8FF', color: '#7E22CE' },
  CONFIRMED_BY_CUSTOMER: { label: 'Đã xác nhận', bg: '#ECFDF5', color: '#047857' },
};

export const REQUEST_TYPE_LABELS = {
  RENEW: 'Gia hạn',
  AMENDMENT: 'Điều chỉnh',
  TERMINATE: 'Thanh lý',
};

export const AVATAR_PALETTE = [
  '#2563EB',
  '#0891B2',
  '#059669',
  '#D97706',
  '#7C3AED',
  '#DB2777',
  '#DC2626',
  '#0F766E',
];

export function formatVND(amount) {
  const num = Number(amount) || 0;
  try {
    return `${num.toLocaleString('vi-VN')} ₫`;
  } catch {
    return `${num} VND`;
  }
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function toInputDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}
