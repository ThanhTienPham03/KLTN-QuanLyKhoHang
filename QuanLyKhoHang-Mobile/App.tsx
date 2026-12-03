import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import UniversalQRScanScreen from './src/screens/UniversalQRScanScreen';
import SerialTraceScreen from './src/screens/SerialTraceScreen';
import { authStorage } from './src/api/authStorage';
import { authApi } from './src/api/authApi';
import { User } from './src/types';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [currentScreen, setCurrentScreen] = useState<'login' | 'home' | 'scan_universal_qr' | 'serial_trace'>('login');
  const [traceInitialSerial, setTraceInitialSerial] = useState<string>('');

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const { token, user } = await authStorage.getAuth();
        if (token && user) {
          setCurrentUser(user);
          setCurrentScreen('home');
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
  }, []);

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
            onLogout={handleLogout}
            onOpenUniversalQRScanner={() => setCurrentScreen('scan_universal_qr')}
            onOpenSerialTrace={(serial?: string) => {
              setTraceInitialSerial(serial || '');
              setCurrentScreen('serial_trace');
            }}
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
            onBack={() => {
              setTraceInitialSerial('');
              setCurrentScreen('home');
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
