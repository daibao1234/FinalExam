import api from './api';

export async function loginApi(email, password) {
  const res = await api.post('/api/auth/login', { email, password });
  return res.data.data; // { token, user }
}

export async function getMeApi() {
  const res = await api.get('/api/auth/me');
  return res.data.data;
}

export async function getDashboardSummaryApi() {
  const res = await api.get('/api/dashboard/summary');
  return res.data.data;
}
