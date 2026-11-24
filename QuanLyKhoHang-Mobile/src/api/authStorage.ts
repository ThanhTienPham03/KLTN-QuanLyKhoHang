import * as SecureStore from 'expo-secure-store';
import { User } from '../types';

const TOKEN_KEY = 'techwms_mobile_token';
const USER_KEY = 'techwms_mobile_user';

// Bộ nhớ đệm RAM dự phòng tức thì cho mọi môi trường
const memoryCache: Record<string, string> = {};

export const authStorage = {
  async saveAuth(token: string, user: User): Promise<void> {
    memoryCache[TOKEN_KEY] = token;
    memoryCache[USER_KEY] = JSON.stringify(user);

    try {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    } catch {
      // Đã lưu an toàn trong memoryCache
    }
  },

  async getAuth(): Promise<{ token: string | null; user: User | null }> {
    let token = memoryCache[TOKEN_KEY] || null;
    let userStr = memoryCache[USER_KEY] || null;

    if (!token) {
      try {
        token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (token) memoryCache[TOKEN_KEY] = token;
      } catch {
        // fallback
      }
    }

    if (!userStr) {
      try {
        userStr = await SecureStore.getItemAsync(USER_KEY);
        if (userStr) memoryCache[USER_KEY] = userStr;
      } catch {
        // fallback
      }
    }

    const user = userStr ? JSON.parse(userStr) : null;
    return { token, user };
  },

  async getToken(): Promise<string | null> {
    if (memoryCache[TOKEN_KEY]) {
      return memoryCache[TOKEN_KEY];
    }
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (token) memoryCache[TOKEN_KEY] = token;
      return token;
    } catch {
      return null;
    }
  },

  async clearAuth(): Promise<void> {
    delete memoryCache[TOKEN_KEY];
    delete memoryCache[USER_KEY];
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
    } catch {
      // ignore
    }
  },
};
