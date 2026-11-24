import { getApiBaseUrl } from './config';
import { LoginResponse, User } from '../types';
import { authStorage } from './authStorage';

export const authApi = {
  /**
   * Đăng nhập hệ thống Spring Boot
   */
  async login(username: string, password: string): Promise<LoginResponse> {
    const url = `${getApiBaseUrl()}/auth/login`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        username: username.trim(),
        password,
      }),
    });

    if (!res.ok) {
      let errorMsg = 'Tên đăng nhập hoặc mật khẩu không chính xác';
      try {
        const errorJson = await res.json();
        errorMsg = errorJson.message || errorMsg;
      } catch {
        const text = await res.text();
        if (text) errorMsg = text;
      }
      throw new Error(errorMsg);
    }

    const json = await res.json();
    const data: LoginResponse = json.data || json;

    // Lưu token và thông tin user vào storage
    await authStorage.saveAuth(data.token, {
      id: data.id,
      username: data.username,
      fullName: data.fullName,
      email: data.email,
      role: data.role,
    });

    return data;
  },

  /**
   * Lấy thông tin tài khoản hiện tại từ JWT
   */
  async getMe(): Promise<User | null> {
    const token = await authStorage.getToken();
    if (!token) return null;

    try {
      const url = `${getApiBaseUrl()}/auth/me`;
      const res = await fetch(url, {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!res.ok) return null;
      const json = await res.json();
      return json.data || json;
    } catch {
      return null;
    }
  },

  /**
   * Đăng xuất
   */
  async logout(): Promise<void> {
    await authStorage.clearAuth();
  },
};
