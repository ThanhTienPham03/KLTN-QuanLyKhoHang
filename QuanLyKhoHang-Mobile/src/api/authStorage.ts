import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { User } from '../types';

const TOKEN_KEY = 'techwms_mobile_token';
const USER_KEY = 'techwms_mobile_user';

// Bộ nhớ đệm RAM dự phòng tức thì cho mọi môi trường
const memoryCache: Record<string, string> = {};

async function setItem(key: string, value: string): Promise<void> {
  memoryCache[key] = value;
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Đã lưu an toàn trong memoryCache
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Đã lưu an toàn trong memoryCache
  }
}

async function getItem(key: string): Promise<string | null> {
  if (memoryCache[key]) {
    return memoryCache[key];
  }
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const val = window.localStorage.getItem(key);
        if (val) memoryCache[key] = val;
        return val;
      }
    } catch {
      // fallback
    }
    return null;
  }
  try {
    const val = await SecureStore.getItemAsync(key);
    if (val) memoryCache[key] = val;
    return val;
  } catch {
    return null;
  }
}

async function removeItem(key: string): Promise<void> {
  delete memoryCache[key];
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // ignore
    }
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // ignore
  }
}

export const authStorage = {
  async saveAuth(token: string, user: User): Promise<void> {
    await setItem(TOKEN_KEY, token);
    await setItem(USER_KEY, JSON.stringify(user));
  },

  async getAuth(): Promise<{ token: string | null; user: User | null }> {
    const token = await getItem(TOKEN_KEY);
    const userStr = await getItem(USER_KEY);

    let user: User | null = null;
    if (userStr) {
      try {
        user = JSON.parse(userStr);
      } catch {
        await removeItem(USER_KEY);
      }
    }
    return { token, user };
  },

  async getToken(): Promise<string | null> {
    return getItem(TOKEN_KEY);
  },

  async clearAuth(): Promise<void> {
    await removeItem(TOKEN_KEY);
    await removeItem(USER_KEY);
  },
};
