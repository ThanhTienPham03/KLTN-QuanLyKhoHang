import { Platform } from 'react-native';

/**
 * Cấu hình Endpoint kết nối Spring Boot Backend
 * - Android Emulator: 10.0.2.2:8080
 * - iOS Simulator / Web: localhost:8080
 * - Thiết bị thật (Expo Go): Thay bằng IP mạng LAN của máy chủ (vd: 192.168.1.15:8080)
 */

let customApiUrl: string | null = null;

export const setCustomApiUrl = (url: string) => {
  customApiUrl = url.trim().replace(/\/+$/, '');
};

export const getApiBaseUrl = (): string => {
  if (customApiUrl) return customApiUrl;
  if (Platform.OS === 'web') return 'http://localhost:8080/api';
  // Địa chỉ IP LAN máy chủ đang chạy Spring Boot (192.168.32.100)
  return 'http://192.168.32.100:8080/api';
};

