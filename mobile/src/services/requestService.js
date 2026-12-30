import api from './api';

export async function listRequestsApi(params = {}) {
  const res = await api.get('/api/requests', { params });
  return res.data.data; // { items, total, ... }
}

export async function createRequestApi(payload) {
  const res = await api.post('/api/requests', payload);
  return res.data.data;
}

export async function updateRequestApi(id, payload) {
  const res = await api.put(`/api/requests/${id}`, payload);
  return res.data.data;
}

export async function deleteRequestApi(id) {
  await api.delete(`/api/requests/${id}`);
}
