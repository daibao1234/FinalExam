import api from './api';

export async function listPartnersApi() {
  const res = await api.get('/api/partners');
  return res.data.data;
}

export async function listContractsApi(params = {}) {
  const res = await api.get('/api/contracts', { params });
  return res.data.data; // { items, total, page, limit, totalPages }
}

export async function getContractDetailApi(id) {
  const res = await api.get(`/api/contracts/${id}`);
  return res.data.data;
}

export async function createContractApi(payload) {
  const res = await api.post('/api/contracts', payload);
  return res.data.data;
}

export async function updateContractApi(id, payload) {
  const res = await api.put(`/api/contracts/${id}`, payload);
  return res.data.data;
}

export async function deleteContractApi(id) {
  await api.delete(`/api/contracts/${id}`);
}

export async function submitContractApi(id) {
  const res = await api.post(`/api/contracts/${id}/submit`);
  return res.data.data;
}
