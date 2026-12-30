import api from './api';

export async function createHandoverApi(contractId, payload) {
  const res = await api.post(`/api/contracts/${contractId}/handovers`, payload);
  return res.data.data;
}

export async function updateHandoverApi(handoverId, payload) {
  const res = await api.patch(`/api/handovers/${handoverId}`, payload);
  return res.data.data;
}
