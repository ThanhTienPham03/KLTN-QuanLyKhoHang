import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from './src/screens/HomeScreen';
import UniversalQRScanScreen from './src/screens/UniversalQRScanScreen';
import WarehouseCopilotMobileScreen from './src/screens/WarehouseCopilotMobileScreen';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'home' | 'scan_universal_qr' | 'copilot'>('home');

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {currentScreen === 'home' && (
        <HomeScreen
          onOpenUniversalQRScanner={() => setCurrentScreen('scan_universal_qr')}
          onOpenCopilot={() => setCurrentScreen('copilot')}
        />
      )}

      {currentScreen === 'scan_universal_qr' && (
        <UniversalQRScanScreen
          onBack={() => setCurrentScreen('home')}
        />
      )}

      {currentScreen === 'copilot' && (
        <WarehouseCopilotMobileScreen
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
});
