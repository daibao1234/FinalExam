import axios from 'axios';
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config/env';
import { deleteToken, getToken } from '../storage/authStorage';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    const token = await getToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const isLoginEndpoint = String(error?.config?.url || '').includes('/api/auth/login');

    if (status === 401 && !isLoginEndpoint) {
      await deleteToken();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

export function normalizeApiError(error) {
  if (error?.isNormalized) return error;

  if (!error?.response) {
    const isTimeout = error?.code === 'ECONNABORTED';
    return {
      isNormalized: true,
      isNetworkError: true,
      status: 0,
      code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
      message: isTimeout
        ? 'Máy chủ phản hồi chậm. Vui lòng thử lại.'
        : 'Không thể kết nối máy chủ. Hãy kiểm tra Wi-Fi/4G hoặc địa chỉ API.',
    };
  }

  const serverError = error.response?.data?.error;
  return {
    isNormalized: true,
    isNetworkError: false,
    status: error.response.status,
    code: serverError?.code || 'HTTP_ERROR',
    message: serverError?.message || `Lỗi máy chủ (${error.response.status}).`,
  };
}

export default api;
