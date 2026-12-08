import { NativeModules, Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Cấu hình Endpoint kết nối Spring Boot Backend
 * - Web: localhost:8080
 * - Thiết bị thật (Expo Go) / Emulator: tự động lấy IP LAN của máy chủ đang chạy Expo Metro bundler
 *   (hoạt động tự động khi đổi Wi-Fi hoặc mang lên trường demo), fallback về IP LAN mặc định.
 */

const DEFAULT_LAN_HOST = '192.168.1.165';
const DEFAULT_API_PORT = process.env.EXPO_PUBLIC_API_PORT || '8080';
const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') || '';

let customApiUrl: string | null = null;

export const setCustomApiUrl = (url: string) => {
  const trimmed = url.trim().replace(/\/+$/, '');
  customApiUrl = trimmed || null;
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
  if (Platform.OS === 'web') return `http://localhost:${DEFAULT_API_PORT}/api`;
  return `http://${resolveLanHost()}:${DEFAULT_API_PORT}/api`;
};
