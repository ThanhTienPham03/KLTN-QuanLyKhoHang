import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import UniversalQRScanScreen from './src/screens/UniversalQRScanScreen';
import SerialTraceScreen from './src/screens/SerialTraceScreen';
import AuditLogScreen from './src/screens/AuditLogScreen';
import { authStorage } from './src/api/authStorage';
import { authApi } from './src/api/authApi';
import { loadCustomApiUrl } from './src/api/config';
import { onMobileUnauthorized } from './src/api/receiptApi';
import {
  createMobileWarehouseSocketClient,
  WarehouseEventPayload,
  WebSocketStatus,
} from './src/api/warehouseSocket';
import { User } from './src/types';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [currentScreen, setCurrentScreen] = useState<'login' | 'home' | 'scan_universal_qr' | 'serial_trace' | 'audit_logs'>('login');
  const [traceInitialSerial, setTraceInitialSerial] = useState<string>('');
  const [wsStatus, setWsStatus] = useState<WebSocketStatus>('disconnected');
  const [lastEvent, setLastEvent] = useState<WarehouseEventPayload | null>(null);

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        await loadCustomApiUrl();
        const { token, user } = await authStorage.getAuth();
        if (token && user) {
          try {
            const verifiedUser = await authApi.getMe();
            if (verifiedUser) {
              setCurrentUser(verifiedUser);
              setCurrentScreen('home');
            } else {
              await authStorage.clearAuth();
              setCurrentUser(null);
              setCurrentScreen('login');
            }
          } catch {
            // Mất kết nối tạm thời: giữ user cache nhưng cho phép thử lại khi có mạng
            setCurrentUser(user);
            setCurrentScreen('home');
          }
        } else {
          if (user && !token) {
            await authStorage.clearAuth();
          }
          setCurrentScreen('login');
        }
      } catch (e) {
        console.warn('Lỗi kiểm tra auth:', e);
        setCurrentScreen('login');
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkAuthStatus();

    const unsubscribe = onMobileUnauthorized(() => {
      setCurrentUser(null);
      setCurrentScreen('login');
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setWsStatus('disconnected');
      return;
    }

    let active = true;
    let socketClient: { disconnect: () => void } | null = null;

    const initSocket = async () => {
      const token = await authStorage.getToken();
      if (!active || !token) return;
      socketClient = createMobileWarehouseSocketClient({
        token,
        onStatusChange: (status) => {
          if (active) setWsStatus(status);
        },
        onReconnectGiveUp: () => {
          void authApi.getMe().then((verified) => {
            if (!verified && active) {
              setCurrentUser(null);
              setCurrentScreen('login');
            }
          }).catch(() => {});
        },
        onEvent: (event) => {
          if (active) setLastEvent(event);
        },
      });
    };

    void initSocket();

    return () => {
      active = false;
      socketClient?.disconnect();
    };
  }, [currentUser]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setCurrentScreen('home');
  };

  const handleLogout = async () => {
    await authApi.logout();
    setCurrentUser(null);
    setCurrentScreen('login');
  };

  if (isCheckingAuth) {
    return (
      <SafeAreaProvider>
        <View style={styles.loadingContainer}>
          <StatusBar style="light" />
          <ActivityIndicator size="large" color="#34d399" />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <StatusBar style="light" />

        {(!currentUser || currentScreen === 'login') && (
          <LoginScreen onLoginSuccess={handleLoginSuccess} />
        )}

        {currentUser && currentScreen === 'home' && (
          <HomeScreen
            currentUser={currentUser}
            wsStatus={wsStatus}
            lastEvent={lastEvent}
            onLogout={handleLogout}
            onOpenUniversalQRScanner={() => setCurrentScreen('scan_universal_qr')}
            onOpenSerialTrace={(serial?: string) => {
              setTraceInitialSerial(serial || '');
              setCurrentScreen('serial_trace');
            }}
            onOpenAuditLogs={
              currentUser.role === 'QUAN_LY_KHO'
                ? () => setCurrentScreen('audit_logs')
                : undefined
            }
          />
        )}

        {currentUser && currentScreen === 'scan_universal_qr' && (
          <UniversalQRScanScreen
            onBack={() => setCurrentScreen('home')}
            onOpenSerialTrace={(serial: string) => {
              setTraceInitialSerial(serial);
              setCurrentScreen('serial_trace');
            }}
          />
        )}

        {currentUser && currentScreen === 'serial_trace' && (
          <SerialTraceScreen
            initialSerial={traceInitialSerial}
            lastEvent={lastEvent}
            onBack={() => {
              setTraceInitialSerial('');
              setCurrentScreen('home');
            }}
          />
        )}

        {currentUser && currentScreen === 'audit_logs' && (
          <AuditLogScreen
            currentUser={currentUser}
            lastEvent={lastEvent}
            onBack={() => setCurrentScreen('home')}
            onOpenSerialTrace={(serial: string) => {
              setTraceInitialSerial(serial);
              setCurrentScreen('serial_trace');
            }}
          />
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
