import { NativeModules, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

/**
 * Cấu hình Endpoint kết nối Spring Boot Backend
 * - Web: same-origin /api (hoặc hostname hiện tại với cổng API khi chạy Expo Dev Server)
 * - Thiết bị thật (Expo Go) / Emulator: tự động lấy IP LAN của máy chủ đang chạy Expo Metro bundler
 */

const DEFAULT_LAN_HOST = '192.168.1.165';
const DEFAULT_API_PORT = process.env.EXPO_PUBLIC_API_PORT || '8080';
const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') || '';
const CUSTOM_URL_STORAGE_KEY = 'techwms_mobile_custom_api_url';

let customApiUrl: string | null = null;

// Khôi phục đồng bộ ngay trên Web nếu có sẵn trong localStorage
if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
  try {
    const stored = window.localStorage.getItem(CUSTOM_URL_STORAGE_KEY);
    if (stored) customApiUrl = stored.trim().replace(/\/+$/, '') || null;
  } catch {
    // ignore storage access errors
  }
}

export const loadCustomApiUrl = async (): Promise<string | null> => {
  if (customApiUrl) return customApiUrl;
  if (Platform.OS === 'web') return customApiUrl;
  try {
    const stored = await SecureStore.getItemAsync(CUSTOM_URL_STORAGE_KEY);
    customApiUrl = stored ? stored.trim().replace(/\/+$/, '') || null : null;
  } catch {
    // ignore
  }
  return customApiUrl;
};

export const setCustomApiUrl = (url: string) => {
  const trimmed = url.trim().replace(/\/+$/, '');
  customApiUrl = trimmed || null;

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      if (customApiUrl) window.localStorage.setItem(CUSTOM_URL_STORAGE_KEY, customApiUrl);
      else window.localStorage.removeItem(CUSTOM_URL_STORAGE_KEY);
    } catch {
      // ignore
    }
    return;
  }

  if (customApiUrl) {
    void SecureStore.setItemAsync(CUSTOM_URL_STORAGE_KEY, customApiUrl).catch(() => {});
  } else {
    void SecureStore.deleteItemAsync(CUSTOM_URL_STORAGE_KEY).catch(() => {});
  }
};

const extractHost = (raw?: string | null): string | null => {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.replace(/^[a-z]+:\/\//i, '').split('/')[0];
  const host = cleaned.split(':')[0]?.trim();
  if (!host || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.exp.direct')) {
    return null;
  }
  return host;
};

const resolveLanHost = (): string => {
  const expoHostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost;

  const fromConstants = extractHost(expoHostUri);
  if (fromConstants) return fromConstants;

  const scriptUrl: string | undefined = NativeModules?.SourceCode?.scriptURL;
  const fromScript = extractHost(scriptUrl);
  if (fromScript) return fromScript;

  return DEFAULT_LAN_HOST;
};

export const getApiBaseUrl = (): string => {
  if (customApiUrl) return customApiUrl;
  if (ENV_API_URL) return ENV_API_URL;
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location) {
      const { origin, port, hostname, protocol } = window.location;
      const isExpoDevPort = port === '8081' || port === '8082' || port === '19006';
      if (!isExpoDevPort && origin && origin.startsWith('http')) {
        return `${origin}/api`;
      }
      const host = hostname || 'localhost';
      const proto = protocol === 'https:' ? 'https:' : 'http:';
      return `${proto}//${host}:${DEFAULT_API_PORT}/api`;
    }
    return `http://localhost:${DEFAULT_API_PORT}/api`;
  }
  return `http://${resolveLanHost()}:${DEFAULT_API_PORT}/api`;
};
