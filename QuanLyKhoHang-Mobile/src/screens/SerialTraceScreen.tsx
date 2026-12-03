import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Modal,
  Platform,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { receiptApi } from '../api/receiptApi';
import { SerialTraceResponse } from '../types';
import SerialTraceResultView from '../components/SerialTraceResultView';

interface Props {
  onBack: () => void;
  initialSerial?: string;
}

export default function SerialTraceScreen({ onBack, initialSerial = '' }: Props) {
  const [serialInput, setSerialInput] = useState(initialSerial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [traceData, setTraceData] = useState<SerialTraceResponse | null>(null);
  const [recentSerials, setRecentSerials] = useState<string[]>([]);

  // Camera Scanner Modal
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [torch, setTorch] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const scanLockRef = useRef(false);

  const handleTrace = async (codeOverride?: string) => {
    const raw = (codeOverride ?? serialInput).trim();
    const cleaned =
      raw.includes(':') && /^(SERIAL|IMEI):/i.test(raw)
        ? raw.substring(raw.indexOf(':') + 1).trim()
        : raw;

    if (!cleaned) {
      setError('Vui lòng nhập hoặc quét mã IMEI / Serial cần truy vết.');
      return;
    }

    setSerialInput(cleaned);
    setLoading(true);
    setError(null);
    setTraceData(null);

    try {
      const data = await receiptApi.traceSerial(cleaned);
      setTraceData(data);
      setRecentSerials((prev) =>
        [data.serialNumber || cleaned, ...prev.filter((s) => s !== (data.serialNumber || cleaned))].slice(0, 5)
      );
    } catch (err: any) {
      setError(err?.message || `Không tìm thấy thông tin cho mã "${cleaned}".`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialSerial && initialSerial.trim()) {
      setSerialInput(initialSerial.trim());
      handleTrace(initialSerial.trim());
    }
  }, [initialSerial]);

  useEffect(() => {
    let sub: any;
    try {
      if (CameraView.isModernBarcodeScannerAvailable) {
        sub = CameraView.onModernBarcodeScanned(async (event: any) => {
          try {
            await CameraView.dismissScanner();
          } catch {}
          if (event?.data && isScannerOpen && !scanLockRef.current) {
            handleScannedBarcode(event.data);
          }
        });
      }
    } catch {}
    return () => {
      try {
        sub?.remove?.();
      } catch {}
    };
  }, [isScannerOpen]);

  const handleOpenScanner = async () => {
    scanLockRef.current = false;
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        setError('Cần cấp quyền Camera để quét mã vạch IMEI/Serial.');
        return;
      }
    }
    setIsScannerOpen(true);
  };

  const handleScannedBarcode = (raw: string) => {
    if (scanLockRef.current) return;
    const cleaned = String(raw || '').trim();
    if (!cleaned) return;
    scanLockRef.current = true;
    try {
      Vibration.vibrate(80);
    } catch {}
    setIsScannerOpen(false);
    handleTrace(cleaned);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Truy Vết IMEI / Serial</Text>
          <Text style={styles.headerSubtitle}>Nguồn gốc NCC, phiếu nhập &amp; xuất kho</Text>
        </View>
        <TouchableOpacity style={styles.scanHeaderBtn} onPress={handleOpenScanner} activeOpacity={0.7}>
          <MaterialCommunityIcons name="barcode-scan" size={20} color="#34d399" />
        </TouchableOpacity>
      </View>

      {/* Search Area */}
      <View style={styles.searchSection}>
        <View style={styles.searchRow}>
          <View style={styles.inputWrap}>
            <Ionicons name="search" size={18} color="#94a3b8" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              value={serialInput}
              onChangeText={setSerialInput}
              placeholder="Nhập mã IMEI (15 số) hoặc Serial..."
              placeholderTextColor="#94a3b8"
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={() => handleTrace()}
            />
            {!!serialInput && (
              <TouchableOpacity
                onPress={() => {
                  setSerialInput('');
                  setError(null);
                }}
                style={styles.clearBtn}
              >
                <Ionicons name="close-circle" size={18} color="#94a3b8" />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[styles.traceBtn, loading && styles.traceBtnDisabled]}
            onPress={() => handleTrace()}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.traceBtnText}>Truy vết</Text>
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.scanPromptBtn} onPress={handleOpenScanner} activeOpacity={0.8}>
          <MaterialCommunityIcons name="camera-iris" size={18} color="#059669" />
          <Text style={styles.scanPromptText}>Quét mã vạch / QR trên hộp máy bằng Camera</Text>
          <Ionicons name="chevron-forward" size={16} color="#059669" />
        </TouchableOpacity>

        {recentSerials.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentStrip}
          >
            <Text style={styles.recentLabel}>Gần đây:</Text>
            {recentSerials.map((code) => (
              <TouchableOpacity
                key={code}
                style={styles.recentChip}
                onPress={() => handleTrace(code)}
              >
                <Text style={styles.recentChipText}>{code}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Body */}
      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {loading && (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.stateTitle}>Đang truy vết vòng đời thiết bị...</Text>
            <Text style={styles.stateDesc}>Đang kiểm tra nhà cung cấp và lịch sử chứng từ kho</Text>
          </View>
        )}

        {!loading && error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={22} color="#e11d48" />
            <View style={{ flex: 1 }}>
              <Text style={styles.errorTitle}>Không thể truy vết mã này</Text>
              <Text style={styles.errorMsg}>{error}</Text>
            </View>
          </View>
        )}

        {!loading && !error && !traceData && (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconCircle}>
              <MaterialCommunityIcons name="shield-search" size={40} color="#2563eb" />
            </View>
            <Text style={styles.emptyTitle}>Sẵn sàng truy vết nguồn gốc thiết bị</Text>
            <Text style={styles.emptyDesc}>
              Nhập mã IMEI/Serial ở trên hoặc mở Camera để quét trực tiếp mã vạch trên vỏ hộp. Hệ thống sẽ hiển thị đầy đủ Nhà cung cấp, Phiếu nhập, Phiếu xuất và Lịch sử thẻ kho.
            </Text>
          </View>
        )}

        {!loading && !error && traceData && <SerialTraceResultView data={traceData} />}

        <View style={{ height: 28 }} />
      </ScrollView>

      {/* Embedded Barcode / QR Camera Modal */}
      <Modal visible={isScannerOpen} animationType="slide">
        <SafeAreaView style={styles.scannerSafe}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torch}
            barcodeScannerSettings={{
              barcodeTypes: [
                'code128',
                'code39',
                'code93',
                'ean13',
                'ean8',
                'upc_a',
                'upc_e',
                'qr',
                'datamatrix',
              ],
            }}
            onBarcodeScanned={(e) => handleScannedBarcode(e.data)}
          />

          <View style={styles.scannerOverlay} pointerEvents="box-none">
            <View style={styles.scannerTopBar}>
              <TouchableOpacity
                style={styles.scannerCircleBtn}
                onPress={() => setIsScannerOpen(false)}
              >
                <Ionicons name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.scannerTitle}>Quét IMEI / Serial</Text>
              <TouchableOpacity
                style={[styles.scannerCircleBtn, torch && { backgroundColor: '#10b981' }]}
                onPress={() => setTorch((t) => !t)}
              >
                <Ionicons name={torch ? 'flash' : 'flash-outline'} size={22} color="#ffffff" />
              </TouchableOpacity>
            </View>

            <View style={styles.scannerAimArea}>
              <View style={styles.aimFrame}>
                <View style={styles.aimLine} />
              </View>
              <Text style={styles.aimHint}>
                Đưa mã vạch IMEI/Serial hoặc mã QR vào giữa khung ngắm
              </Text>
            </View>

            <View style={styles.scannerBottomBar}>
              <TouchableOpacity
                style={styles.manualFallbackBtn}
                onPress={() => setIsScannerOpen(false)}
              >
                <Text style={styles.manualFallbackText}>Đóng &amp; Nhập thủ công</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  topBar: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 36 : 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#1e293b',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#ffffff',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
  scanHeaderBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
  },
  searchSection: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    gap: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 44,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  clearBtn: {
    padding: 4,
  },
  traceBtn: {
    height: 44,
    paddingHorizontal: 16,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 88,
  },
  traceBtnDisabled: {
    opacity: 0.65,
  },
  traceBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  scanPromptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  scanPromptText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#047857',
  },
  recentStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  recentLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  recentChip: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  recentChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  body: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  bodyContent: {
    padding: 16,
  },
  stateBox: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 10,
  },
  stateTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  stateDesc: {
    fontSize: 12,
    color: '#64748b',
  },
  errorBox: {
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#9f1239',
  },
  errorMsg: {
    fontSize: 12,
    color: '#be123c',
    marginTop: 2,
    lineHeight: 18,
  },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 28,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    marginTop: 8,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
  },
  // Embedded Scanner Modal
  scannerSafe: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scannerOverlay: {
    ...(StyleSheet.absoluteFill as any),
    justifyContent: 'space-between',
  },
  scannerTopBar: {
    paddingTop: Platform.OS === 'android' ? 36 : 16,
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scannerCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ffffff',
  },
  scannerAimArea: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  aimFrame: {
    width: 280,
    height: 150,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#10b981',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  aimLine: {
    height: 2,
    backgroundColor: '#10b981',
  },
  aimHint: {
    marginTop: 14,
    fontSize: 13,
    color: '#e2e8f0',
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  scannerBottomBar: {
    padding: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
  },
  manualFallbackBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  manualFallbackText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
