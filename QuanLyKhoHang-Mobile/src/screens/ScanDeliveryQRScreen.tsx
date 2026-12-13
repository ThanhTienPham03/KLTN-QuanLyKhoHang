import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlatformBarcodeScanner, { usePlatformCameraPermission } from '../components/PlatformBarcodeScanner';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { DeliveryQRPayload, DeliveryQRItem } from '../types';
import { MOCK_DELIVERY_PAYLOADS } from '../mock/deliverySamples';
import { receiptApi } from '../api/receiptApi';
import { showPlatformAlert } from '../utils/platformAlert';

interface Props {
  onBack: () => void;
  onSuccess?: (message: string) => void;
}

export default function ScanDeliveryQRScreen({ onBack, onSuccess }: Props) {
  const [permission, requestPermission] = usePlatformCameraPermission();
  const [torch, setTorch] = useState<boolean>(false);
  const [scannedPayload, setScannedPayload] = useState<DeliveryQRPayload | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | number>('');
  const [selectedTicketCode, setSelectedTicketCode] = useState<string>('');
  const [pendingTickets, setPendingTickets] = useState<any[]>([]);
  const [stepMode, setStepMode] = useState<'create_step1' | 'fill_step3'>('create_step1');

  // Xử lý khi camera quét được mã vạch / QR
  const handleBarcodeScanned = ({ data }: { type: string; data: string }) => {
    if (scannedPayload) return; // Đang hiển thị kết quả, không quét đè
    try {
      const parsed = JSON.parse(data);
      if (parsed.items && Array.isArray(parsed.items)) {
        setScannedPayload(parsed as DeliveryQRPayload);
        loadPendingTickets();
      } else {
        showPlatformAlert(
          'Mã QR không đúng định dạng',
          'Mã QR này không chứa danh sách kiện hàng hợp lệ từ Nhà cung cấp.'
        );
      }
    } catch {
      showPlatformAlert(
        'Không thể đọc QR',
        'Nội dung quét được không phải là chuỗi JSON kiện hàng hợp lệ.'
      );
    }
  };

  // Nạp dữ liệu mẫu nhanh (dành cho demo và đồ án)
  const handleLoadMockSample = (vendor: 'apple' | 'samsung') => {
    const sample = MOCK_DELIVERY_PAYLOADS[vendor];
    setScannedPayload(sample);
    loadPendingTickets();
  };

  const loadPendingTickets = async () => {
    try {
      const tickets = await receiptApi.getPendingImeiReceipts();
      setPendingTickets(tickets);
      if (tickets.length > 0) {
        setSelectedTicketId(tickets[0].id);
        setSelectedTicketCode(tickets[0].code || String(tickets[0].id));
      }
    } catch {
      // Bỏ qua lỗi kết nối nền
    }
  };

  // Xử lý Bước 1: Tạo mới phiếu nhập từ QR
  const handleCreateNewReceipt = async () => {
    if (!scannedPayload) return;
    setIsSubmitting(true);
    try {
      await receiptApi.createReceiptFromQR(scannedPayload, { autoIncludeSerials: true });
      showPlatformAlert(
        'Thành công',
        `Đã tạo phiếu nhập kho từ kiện hàng ${scannedPayload.poCode} của ${scannedPayload.nccName}!`,
        [
          {
            text: 'OK',
            onPress: () => {
              setScannedPayload(null);
              if (onSuccess) onSuccess('Tạo phiếu nhập từ QR thành công');
              onBack();
            },
          },
        ]
      );
    } catch (err: any) {
      showPlatformAlert('Lỗi tạo phiếu', err.message || 'Không thể kết nối đến máy chủ kho.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Xử lý Bước 3: Nạp danh sách Serial/IMEI vào phiếu nhập đang chờ
  const handleFillSerialsToPendingTicket = async () => {
    if (!scannedPayload) return;
    if (!selectedTicketId) {
      showPlatformAlert('Chưa chọn phiếu', 'Vui lòng chọn phiếu nhập cần nạp Serial/IMEI.');
      return;
    }
    setIsSubmitting(true);
    try {
      const batches = scannedPayload.items
        .filter((it: DeliveryQRItem) => it.hasImei && it.imeis && it.imeis.length > 0)
        .map((it: DeliveryQRItem) => ({
          sku: it.sku,
          serials: it.imeis || [],
        }));

      await receiptApi.submitSerialsForReceipt(selectedTicketId, batches);
      showPlatformAlert(
        'Hoàn tất nạp IMEI',
        `Đã nạp toàn bộ danh sách Serial/IMEI từ kiện hàng vào phiếu ${selectedTicketCode || selectedTicketId}!`,
        [
          {
            text: 'OK',
            onPress: () => {
              setScannedPayload(null);
              if (onSuccess) onSuccess('Đã hoàn tất nạp IMEI vào phiếu nhập');
              onBack();
            },
          },
        ]
      );
    } catch (err: any) {
      showPlatformAlert('Lỗi nạp Serial/IMEI', err.message || 'Lỗi khi gửi dữ liệu lên máy chủ.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Kiểm tra quyền Camera
  if (!permission) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.statusText}>Đang khởi tạo máy ảnh...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <MaterialCommunityIcons name="camera-off" size={64} color="#f43f5e" />
        <Text style={styles.permissionTitle}>Cần quyền truy cập Máy ảnh</Text>
        <Text style={styles.permissionDesc}>
          Ứng dụng cần quyền Camera để quét mã QR kiện hàng và mã vạch Serial/IMEI.
        </Text>
        <TouchableOpacity style={styles.grantButton} onPress={requestPermission}>
          <Text style={styles.grantButtonText}>Cấp quyền Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelButton} onPress={onBack}>
          <Text style={styles.cancelButtonText}>Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const totalImeisCount = scannedPayload
    ? scannedPayload.items.reduce((sum: number, item: DeliveryQRItem) => sum + (item.imeis?.length || 0), 0)
    : 0;

  return (
    <View style={styles.container}>
      {/* Live Camera Scanner */}
      <PlatformBarcodeScanner
        style={StyleSheet.absoluteFill}
        torch={torch}
        paused={Boolean(scannedPayload)}
        barcodeTypes={['qr']}
        onBarcodeScanned={(e) => handleBarcodeScanned({ type: 'qr', data: e.data })}
      />

      {/* Top Overlay Header */}
      <SafeAreaView style={styles.topBar}>
        <TouchableOpacity style={styles.iconCircleBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>

        <View style={styles.topTitleBox}>
          <Text style={styles.topTitle}>Quét QR Kiện Hàng NCC</Text>
          <Text style={styles.topSubtitle}>Hướng camera vào mã QR dán trên thùng hàng</Text>
        </View>

        <TouchableOpacity
          style={[styles.iconCircleBtn, torch && styles.iconActiveBtn]}
          onPress={() => setTorch(!torch)}
        >
          <Ionicons name={torch ? 'flash' : 'flash-off'} size={22} color="#ffffff" />
        </TouchableOpacity>
      </SafeAreaView>

      {/* Viewfinder Target Box */}
      <View style={styles.viewfinderContainer} pointerEvents="box-none">
        <View style={styles.viewfinderBox} pointerEvents="none">
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />
          <View style={styles.laserLine} />
        </View>
        <Text style={styles.hintText}>Mã QR chứa danh sách SKU & dải IMEI xuất xưởng</Text>
      </View>

      {/* Bottom Quick Test Demo Bar */}
      <View style={styles.bottomBar}>
        <Text style={styles.sampleSectionTitle}>🧪 THỬ NGHIỆM MẪU QR NCC (KHÔNG CẦN IN GIẤY):</Text>
        <View style={styles.sampleBtnRow}>
          <TouchableOpacity
            style={[styles.sampleBtn, styles.sampleAppleBtn]}
            onPress={() => handleLoadMockSample('apple')}
          >
            <MaterialCommunityIcons name="apple" size={18} color="#ffffff" />
            <Text style={styles.sampleBtnText}>Apple VN (iPhone 16 + iPad)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.sampleBtn, styles.sampleSamsungBtn]}
            onPress={() => handleLoadMockSample('samsung')}
          >
            <MaterialCommunityIcons name="cellphone" size={18} color="#ffffff" />
            <Text style={styles.sampleBtnText}>Samsung (S24 Ultra)</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ================= MODAL HIỂN THỊ CHI TIẾT KIỆN HÀNG SAU KHI QUÉT ================= */}
      {scannedPayload && (
        <Modal visible={true} transparent={true} animationType="slide" onRequestClose={() => setScannedPayload(null)}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalSheet}>
              {/* Header Modal */}
              <View style={styles.modalHeader}>
                <View style={styles.vendorIconBox}>
                  <MaterialCommunityIcons name="package-variant-closed" size={28} color="#10b981" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalVendorName}>{scannedPayload.nccName}</Text>
                  <Text style={styles.modalPoCode}>
                    Mã kiện: <Text style={styles.boldText}>{scannedPayload.poCode}</Text> • Ngày:{' '}
                    {scannedPayload.deliveryDate || 'Hôm nay'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeModalBtn}
                  onPress={() => setScannedPayload(null)}
                >
                  <Ionicons name="close" size={22} color="#94a3b8" />
                </TouchableOpacity>
              </View>

              {/* Tabs Quy trình: Bước 1 vs Bước 3 */}
              <View style={styles.processTabContainer}>
                <TouchableOpacity
                  style={[
                    styles.processTab,
                    stepMode === 'create_step1' && styles.processTabActive,
                  ]}
                  onPress={() => setStepMode('create_step1')}
                >
                  <Text
                    style={[
                      styles.processTabText,
                      stepMode === 'create_step1' && styles.processTabTextActive,
                    ]}
                  >
                    📦 BƯỚC 1: Lập Phiếu Mới
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.processTab,
                    stepMode === 'fill_step3' && styles.processTabActive,
                  ]}
                  onPress={() => setStepMode('fill_step3')}
                >
                  <Text
                    style={[
                      styles.processTabText,
                      stepMode === 'fill_step3' && styles.processTabTextActive,
                    ]}
                  >
                    ⚡ BƯỚC 3: Nạp Vào Phiếu Đã Duyệt
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {/* Tóm tắt số lượng */}
                <View style={styles.summaryStatsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Mặt hàng</Text>
                    <Text style={styles.statValue}>{scannedPayload.items.length} SP</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Tổng số lượng</Text>
                    <Text style={styles.statValue}>
                      {scannedPayload.items.reduce((s: number, it: DeliveryQRItem) => s + it.qty, 0)} máy/món
                    </Text>
                  </View>
                  <View style={[styles.statBox, { borderRightWidth: 0 }]}>
                    <Text style={styles.statLabel}>Mã Serial/IMEI</Text>
                    <Text style={[styles.statValue, { color: '#a855f7' }]}>
                      {totalImeisCount} mã
                    </Text>
                  </View>
                </View>

                {/* Nếu chọn Bước 3: Cho chọn phiếu nhập đang chờ nạp IMEI */}
                {stepMode === 'fill_step3' && (
                  <View style={styles.pendingTicketPicker}>
                    <Text style={styles.pickerTitle}>
                      🎯 Chọn phiếu nhập kho cần nạp Serial/IMEI:
                    </Text>
                    {pendingTickets.length === 0 ? (
                      <View style={styles.emptyPendingBox}>
                        <Text style={styles.emptyPendingText}>
                          Không có phiếu nhập nào đang ở trạng thái "Chờ nạp IMEI". Bạn hãy chuyển sang
                          Bước 1 để tạo phiếu mới.
                        </Text>
                      </View>
                    ) : (
                      pendingTickets.map((ticket: any) => {
                        const isSelected = String(selectedTicketId) === String(ticket.id);
                        return (
                          <TouchableOpacity
                            key={ticket.id}
                            style={[
                              styles.ticketOption,
                              isSelected && styles.ticketOptionSelected,
                            ]}
                            onPress={() => {
                              setSelectedTicketId(ticket.id);
                              setSelectedTicketCode(ticket.code || String(ticket.id));
                            }}
                          >
                            <Ionicons
                              name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                              size={20}
                              color={isSelected ? '#10b981' : '#64748b'}
                            />
                            <View style={{ flex: 1, marginLeft: 8 }}>
                              <Text style={styles.ticketOptionCode}>
                                {ticket.code || ticket.id} • {ticket.supplierName}
                              </Text>
                              <Text style={styles.ticketOptionSub}>
                                Trạng thái: Chờ nạp IMEI thực tế
                              </Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })
                    )}
                  </View>
                )}

                {/* Danh sách các sản phẩm và IMEI bóc tách từ QR */}
                <Text style={styles.sectionHeader}>CHI TIẾT SẢN PHẨM & MÃ SERIAL/IMEI TỪ NCC:</Text>
                {scannedPayload.items.map((item: DeliveryQRItem, idx: number) => (
                  <View key={idx} style={styles.productCard}>
                    <View style={styles.productCardHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.productName}>{item.name}</Text>
                        <Text style={styles.productSku}>SKU: {item.sku}</Text>
                      </View>
                      <View style={styles.qtyBadge}>
                        <Text style={styles.qtyBadgeText}>SL: {item.qty}</Text>
                      </View>
                    </View>

                    {item.hasImei && item.imeis && item.imeis.length > 0 ? (
                      <View style={styles.imeiListBox}>
                        <View style={styles.imeiListHeader}>
                          <Ionicons name="barcode-outline" size={16} color="#a855f7" />
                          <Text style={styles.imeiCountText}>
                            Đã bóc tách {item.imeis.length} mã Serial/IMEI:
                          </Text>
                        </View>
                        <View style={styles.imeiChipContainer}>
                          {item.imeis.map((imei: string, i: number) => (
                            <View key={i} style={styles.imeiChip}>
                              <Text style={styles.imeiChipText}>{imei}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    ) : (
                      <View style={styles.nonImeiBox}>
                        <Text style={styles.nonImeiText}>
                          Hàng phụ kiện thông thường (quản lý theo số lượng, không có IMEI)
                        </Text>
                      </View>
                    )}
                  </View>
                ))}
              </ScrollView>

              {/* Footer Actions */}
              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.btnSecondary}
                  onPress={() => setScannedPayload(null)}
                >
                  <Text style={styles.btnSecondaryText}>Hủy / Quét lại</Text>
                </TouchableOpacity>

                {stepMode === 'create_step1' ? (
                  <TouchableOpacity
                    style={[styles.btnPrimary, isSubmitting && styles.btnDisabled]}
                    onPress={handleCreateNewReceipt}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Ionicons name="document-text-outline" size={18} color="#ffffff" />
                        <Text style={styles.btnPrimaryText}>Tạo Phiếu Nhập Mới</Text>
                      </>
                    )}
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.btnPrimary,
                      { backgroundColor: '#a855f7' },
                      isSubmitting && styles.btnDisabled,
                    ]}
                    onPress={handleFillSerialsToPendingTicket}
                    disabled={isSubmitting || pendingTickets.length === 0}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-done" size={18} color="#ffffff" />
                        <Text style={styles.btnPrimaryText}>Nạp Vào Phiếu</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </Modal>
      )}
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
  statusText: {
    marginTop: 12,
    color: '#94a3b8',
    fontSize: 14,
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 16,
    textAlign: 'center',
  },
  permissionDesc: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginVertical: 12,
    lineHeight: 20,
  },
  grantButton: {
    backgroundColor: '#10b981',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  grantButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  cancelButton: {
    paddingVertical: 12,
    marginTop: 8,
  },
  cancelButtonText: {
    color: '#64748b',
    fontSize: 14,
  },
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 36 : 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  iconCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  iconActiveBtn: {
    backgroundColor: '#f59e0b',
  },
  topTitleBox: {
    alignItems: 'center',
  },
  topTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  topSubtitle: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  viewfinderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewfinderBox: {
    width: 260,
    height: 260,
    borderRadius: 20,
    position: 'relative',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#10b981',
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 16 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 16 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 16 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 16 },
  laserLine: {
    width: '90%',
    height: 2,
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  hintText: {
    color: '#cbd5e1',
    fontSize: 12,
    marginTop: 20,
    textAlign: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 30,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  sampleSectionTitle: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  sampleBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sampleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 6,
  },
  sampleAppleBtn: {
    backgroundColor: '#334155',
  },
  sampleSamsungBtn: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#38bdf8',
  },
  sampleBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '90%',
    borderWidth: 1,
    borderColor: '#334155',
    paddingBottom: Platform.OS === 'android' ? 20 : 34,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    gap: 12,
  },
  vendorIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalVendorName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalPoCode: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  boldText: {
    color: '#10b981',
    fontWeight: 'bold',
  },
  closeModalBtn: {
    padding: 6,
  },
  processTabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#1e293b',
    gap: 8,
  },
  processTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#0f172a',
  },
  processTabActive: {
    backgroundColor: '#10b981',
  },
  processTabText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: 'bold',
  },
  processTabTextActive: {
    color: '#ffffff',
  },
  modalBody: {
    padding: 16,
    maxHeight: 400,
  },
  summaryStatsRow: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    borderRadius: 14,
    paddingVertical: 12,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#334155',
  },
  statLabel: {
    color: '#94a3b8',
    fontSize: 11,
  },
  statValue: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 2,
  },
  pendingTicketPicker: {
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  pickerTitle: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptyPendingBox: {
    padding: 8,
  },
  emptyPendingText: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 18,
  },
  ticketOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#0f172a',
    borderRadius: 10,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  ticketOptionSelected: {
    borderColor: '#10b981',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  ticketOptionCode: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  ticketOptionSub: {
    color: '#94a3b8',
    fontSize: 11,
  },
  sectionHeader: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  productCard: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  productCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  productName: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  productSku: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  qtyBadge: {
    backgroundColor: '#334155',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  qtyBadgeText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: 'bold',
  },
  imeiListBox: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  imeiListHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  imeiCountText: {
    color: '#c084fc',
    fontSize: 11,
    fontWeight: 'bold',
  },
  imeiChipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  imeiChip: {
    backgroundColor: 'rgba(168, 85, 247, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  imeiChipText: {
    color: '#e9d5ff',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  nonImeiBox: {
    marginTop: 6,
  },
  nonImeiText: {
    color: '#64748b',
    fontSize: 11,
    fontStyle: 'italic',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    gap: 10,
  },
  btnSecondary: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondaryText: {
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '600',
  },
  btnPrimary: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});

