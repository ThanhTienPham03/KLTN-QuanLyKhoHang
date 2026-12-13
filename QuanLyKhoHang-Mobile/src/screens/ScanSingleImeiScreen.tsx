import React, { useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  TextInput,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlatformBarcodeScanner, { usePlatformCameraPermission } from '../components/PlatformBarcodeScanner';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { showPlatformAlert } from '../utils/platformAlert';

interface Props {
  onBack: () => void;
  onConfirmList?: (imeis: string[]) => void;
}

export default function ScanSingleImeiScreen({ onBack, onConfirmList }: Props) {
  const [permission, requestPermission] = usePlatformCameraPermission();
  const [torch, setTorch] = useState<boolean>(false);
  const [scannedImeis, setScannedImeis] = useState<string[]>([]);
  const [manualInput, setManualInput] = useState<string>('');
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const lastScanRef = useRef<{ code: string; ts: number }>({ code: '', ts: 0 });

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    const cleaned = data.trim().toUpperCase();
    if (!cleaned) return;

    const now = Date.now();
    if (lastScanRef.current.code === cleaned && now - lastScanRef.current.ts < 1200) {
      return;
    }
    lastScanRef.current = { code: cleaned, ts: now };

    let duplicate = false;
    setScannedImeis((prev) => {
      if (prev.includes(cleaned)) {
        duplicate = true;
        return prev;
      }
      return [cleaned, ...prev];
    });
    setLastScanned(duplicate ? `Đã quét mã này rồi: ${cleaned}` : `✅ Đã nhận: ${cleaned}`);
  };

  const handleAddManual = () => {
    const cleaned = manualInput.trim().toUpperCase();
    if (!cleaned) return;
    if (scannedImeis.includes(cleaned)) {
      showPlatformAlert('Trùng lặp', 'Mã Serial/IMEI này đã có trong danh sách vừa quét.');
      return;
    }
    setScannedImeis((prev) => (prev.includes(cleaned) ? prev : [cleaned, ...prev]));
    setManualInput('');
    setLastScanned(`✅ Đã thêm thủ công: ${cleaned}`);
  };

  const handleRemoveImei = (code: string) => {
    setScannedImeis((prev) => prev.filter((c) => c !== code));
  };

  const handleClearAll = () => {
    if (scannedImeis.length === 0) return;
    showPlatformAlert('Xóa danh sách', 'Bạn có chắc chắn muốn xóa tất cả mã đã quét không?', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa hết', style: 'destructive', onPress: () => setScannedImeis([]) },
    ]);
  };

  if (!permission || !permission.granted) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Text style={styles.permissionTitle}>Cần quyền máy ảnh</Text>
        <TouchableOpacity style={styles.grantButton} onPress={requestPermission}>
          <Text style={styles.grantButtonText}>Cấp quyền Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelButton} onPress={onBack}>
          <Text style={styles.cancelButtonText}>Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      {/* Nửa trên: Camera quét Barcode 1D / 2D */}
      <View style={styles.cameraHalf}>
        <PlatformBarcodeScanner
          style={StyleSheet.absoluteFill}
          torch={torch}
          barcodeTypes={['code128', 'code39', 'ean13', 'qr']}
          onBarcodeScanned={handleBarcodeScanned}
        />

        {/* Top Control Bar */}
        <SafeAreaView style={styles.topBar}>
          <TouchableOpacity style={styles.iconCircleBtn} onPress={onBack}>
            <Ionicons name="arrow-back" size={24} color="#ffffff" />
          </TouchableOpacity>

          <View style={styles.counterBadge}>
            <Text style={styles.counterText}>Đã quét: {scannedImeis.length} máy</Text>
          </View>

          <TouchableOpacity
            style={[styles.iconCircleBtn, torch && styles.iconActiveBtn]}
            onPress={() => setTorch(!torch)}
          >
            <Ionicons name={torch ? 'flash' : 'flash-off'} size={22} color="#ffffff" />
          </TouchableOpacity>
        </SafeAreaView>

        {/* Viewfinder ngắm mã vạch ngang */}
        <View style={styles.barcodeTargetBox} pointerEvents="box-none">
          <View style={styles.horizontalAimLine} />
        </View>

        {lastScanned && (
          <View style={styles.toastBox}>
            <Text style={styles.toastText}>{lastScanned}</Text>
          </View>
        )}
      </View>

      {/* Nửa dưới: Danh sách kết quả & Nhập thủ công */}
      <View style={styles.listHalf}>
        {/* Input thủ công dự phòng */}
        <View style={styles.manualInputRow}>
          <TextInput
            style={styles.inputField}
            placeholder="Nhập thủ công Serial/IMEI..."
            placeholderTextColor="#64748b"
            value={manualInput}
            onChangeText={setManualInput}
            autoCapitalize="characters"
          />
          <TouchableOpacity style={styles.btnAddManual} onPress={handleAddManual}>
            <Ionicons name="add" size={22} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Header danh sách */}
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Danh Sách Mã Vừa Quét ({scannedImeis.length})</Text>
          {scannedImeis.length > 0 && (
            <TouchableOpacity onPress={handleClearAll}>
              <Text style={styles.clearText}>Xóa tất cả</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Danh sách FlatList */}
        <FlatList
          data={scannedImeis}
          keyExtractor={(item) => item}
          renderItem={({ item, index }) => (
            <View style={styles.imeiRow}>
              <View style={styles.indexCircle}>
                <Text style={styles.indexText}>{scannedImeis.length - index}</Text>
              </View>
              <Text style={styles.imeiText}>{item}</Text>
              <TouchableOpacity onPress={() => handleRemoveImei(item)}>
                <Ionicons name="trash-outline" size={18} color="#f43f5e" />
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <MaterialCommunityIcons name="barcode-scan" size={40} color="#475569" />
              <Text style={styles.emptyText}>Chưa có mã nào được quét</Text>
            </View>
          }
        />

        {/* Nút hoàn tất */}
        {scannedImeis.length > 0 && (
          <View style={styles.bottomConfirmBar}>
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={() => {
                if (onConfirmList) onConfirmList(scannedImeis);
                showPlatformAlert('Thành công', `Đã lưu danh sách ${scannedImeis.length} mã Serial/IMEI!`, [
                  { text: 'OK', onPress: onBack },
                ]);
              }}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color="#ffffff" />
              <Text style={styles.confirmBtnText}>Xác Nhận ({scannedImeis.length} mã)</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  permissionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  grantButton: {
    backgroundColor: '#10b981',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  grantButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  cancelButton: {
    marginTop: 10,
  },
  cancelButtonText: {
    color: '#94a3b8',
  },
  cameraHalf: {
    height: '42%',
    position: 'relative',
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 36 : 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  iconCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconActiveBtn: {
    backgroundColor: '#f59e0b',
  },
  counterBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.9)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  counterText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  barcodeTargetBox: {
    width: 280,
    height: 100,
    borderWidth: 2,
    borderColor: '#10b981',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
  },
  horizontalAimLine: {
    width: '90%',
    height: 2,
    backgroundColor: '#ef4444',
  },
  toastBox: {
    position: 'absolute',
    bottom: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  toastText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  listHalf: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    marginTop: -16,
  },
  manualInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  inputField: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 13,
  },
  btnAddManual: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  listTitle: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: 'bold',
  },
  clearText: {
    color: '#f43f5e',
    fontSize: 12,
    fontWeight: '600',
  },
  imeiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 6,
    gap: 10,
  },
  indexCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  indexText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: 'bold',
  },
  imeiText: {
    flex: 1,
    color: '#ffffff',
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '600',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 30,
    gap: 8,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
  },
  bottomConfirmBar: {
    paddingTop: 10,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  confirmBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

