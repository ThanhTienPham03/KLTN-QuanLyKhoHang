import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from './src/screens/HomeScreen';
import ScanDeliveryQRScreen from './src/screens/ScanDeliveryQRScreen';
import ScanSingleImeiScreen from './src/screens/ScanSingleImeiScreen';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'home' | 'scan_delivery_qr' | 'scan_single_imei'>('home');

  const handleSuccess = (msg: string) => {
    Alert.alert('Thành công', msg);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {currentScreen === 'home' && (
        <HomeScreen
          onOpenQRScanner={() => setCurrentScreen('scan_delivery_qr')}
          onOpenSingleImeiScanner={() => setCurrentScreen('scan_single_imei')}
        />
      )}

      {currentScreen === 'scan_delivery_qr' && (
        <ScanDeliveryQRScreen
          onBack={() => setCurrentScreen('home')}
          onSuccess={handleSuccess}
        />
      )}

      {currentScreen === 'scan_single_imei' && (
        <ScanSingleImeiScreen
          onBack={() => setCurrentScreen('home')}
          onConfirmList={(imeis) => {
            handleSuccess(`Đã ghi nhận ${imeis.length} mã Serial/IMEI`);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1329',
  },
});

