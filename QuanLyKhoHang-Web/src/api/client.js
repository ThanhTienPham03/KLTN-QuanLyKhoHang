// Base API client using native fetch with JWT authorization and unified error handling

const BASE_URL = '/api';

export async function request(endpoint, options = {}) {
  const token = localStorage.getItem('techwms_token') || localStorage.getItem('token');
  
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }

  const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  try {
    const response = await fetch(url, config);
    
    // Parse JSON
    let data;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      if (
        response.status === 401 ||
        (response.status === 403 && (!token || (data && typeof data === 'object' && (data.status === 401 || data.message?.includes('hết hạn') || data.message?.includes('đăng nhập')))))
      ) {
        localStorage.removeItem('techwms_token');
        localStorage.removeItem('techwms_user');
        window.dispatchEvent(new Event('techwms_logout'));
      }
      const errMsg = (data && data.message) || (response.status === 403 ? 'Bạn không có quyền thực hiện thao tác này (403 Forbidden)' : response.statusText) || 'Có lỗi xảy ra từ máy chủ';
      const error = new Error(errMsg);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    // Spring Boot returns ApiResponse { success, message, data, timestamp }
    return data && typeof data === 'object' && 'data' in data ? data.data : data;
  } catch (err) {
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      const error = new Error('Không thể kết nối đến máy chủ Backend (http://localhost:8080). Vui lòng kiểm tra xem Backend Spring Boot đã được khởi động chưa!');
      error.isNetworkError = true;
      throw error;
    }
    throw err;
  }
}

export const api = {
  get: (endpoint, options) => request(endpoint, { method: 'GET', ...options }),
  post: (endpoint, body, options) => request(endpoint, { method: 'POST', body, ...options }),
  put: (endpoint, body, options) => request(endpoint, { method: 'PUT', body, ...options }),
  patch: (endpoint, body, options) => request(endpoint, { method: 'PATCH', body, ...options }),
  delete: (endpoint, options) => request(endpoint, { method: 'DELETE', ...options }),
};
