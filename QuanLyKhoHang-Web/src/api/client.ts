// Base API client using native fetch with HttpOnly Cookie JWT authorization and unified error handling

const BASE_URL = '/api';

export interface RequestOptions extends RequestInit {
  headers?: Record<string, string>;
  skipAuthEvent?: boolean;
}

export interface ApiCustomError extends Error {
  status?: number;
  data?: any;
  isNetworkError?: boolean;
}

export async function request<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { skipAuthEvent, headers: optionHeaders, ...fetchOptions } = options;

  const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;
  const hasBody = fetchOptions.body !== undefined && fetchOptions.body !== null;

  const headers: Record<string, string> = {
    ...(hasBody && !isFormData ? { 'Content-Type': 'application/json' } : {}),
    'Accept': 'application/json',
    ...(optionHeaders || {}),
  };

  const config: RequestInit = {
    credentials: 'include',
    ...fetchOptions,
    headers,
  };

  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }

  const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  try {
    const response = await fetch(url, config);

    // Parse JSON or text
    let data: any;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      if (
        !skipAuthEvent &&
        (response.status === 401 ||
          (response.status === 403 && data && typeof data === 'object' && (data.status === 401 || data.message?.includes('hết hạn') || data.message?.includes('đăng nhập'))))
      ) {
        localStorage.removeItem('techwms_token');
        localStorage.removeItem('token');
        localStorage.removeItem('techwms_user');
        window.dispatchEvent(new Event('techwms_logout'));
      }
      const errMsg = (data && data.message) || (response.status === 403 ? 'Bạn không có quyền thực hiện thao tác này (403 Forbidden)' : response.statusText) || 'Có lỗi xảy ra từ máy chủ';
      const error: ApiCustomError = new Error(errMsg);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    // Spring Boot returns ApiResponse { success, message, data, timestamp }
    return data && typeof data === 'object' && 'data' in data ? data.data : data;
  } catch (err: any) {
    if (err instanceof TypeError || err?.name === 'TypeError') {
      const error: ApiCustomError = new Error('Không thể kết nối đến máy chủ Backend. Vui lòng kiểm tra kết nối mạng hoặc trạng thái máy chủ!');
      error.isNetworkError = true;
      throw error;
    }
    throw err;
  }
}

export const api = {
  get: <T = any>(endpoint: string, options?: RequestOptions) => request<T>(endpoint, { method: 'GET', ...options }),
  post: <T = any>(endpoint: string, body?: any, options?: RequestOptions) => request<T>(endpoint, { method: 'POST', body, ...options }),
  put: <T = any>(endpoint: string, body?: any, options?: RequestOptions) => request<T>(endpoint, { method: 'PUT', body, ...options }),
  patch: <T = any>(endpoint: string, body?: any, options?: RequestOptions) => request<T>(endpoint, { method: 'PATCH', body, ...options }),
  delete: <T = any>(endpoint: string, options?: RequestOptions) => request<T>(endpoint, { method: 'DELETE', ...options }),
};
