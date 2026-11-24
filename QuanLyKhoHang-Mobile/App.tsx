import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import UniversalQRScanScreen from './src/screens/UniversalQRScanScreen';
import { authStorage } from './src/api/authStorage';
import { authApi } from './src/api/authApi';
import { User } from './src/types';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [currentScreen, setCurrentScreen] = useState<'login' | 'home' | 'scan_universal_qr'>('login');

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const { user } = await authStorage.getAuth();
        if (user) {
          setCurrentUser(user);
          setCurrentScreen('home');
        } else {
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
      <View style={styles.loadingContainer}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#34d399" />
      </View>
    );
  }

  return (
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
        />
      )}

      {currentUser && currentScreen === 'scan_universal_qr' && (
        <UniversalQRScanScreen
          onBack={() => setCurrentScreen('home')}
        />
      )}
    </View>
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
