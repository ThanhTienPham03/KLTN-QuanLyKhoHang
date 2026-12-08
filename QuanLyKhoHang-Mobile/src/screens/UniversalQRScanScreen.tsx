import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
  Platform,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { receiptApi, QrLookupError, QrLookupErrorType } from '../api/receiptApi';
import { getApiBaseUrl } from '../api/config';
import { QrLookupResult } from '../types';
import SerialTraceResultView from '../components/SerialTraceResultView';

interface ScanErrorState {
  type: QrLookupErrorType;
  code: string;
  message: string;
  apiUrl: string;
}

interface Props {
  onBack: () => void;
  onOpenSerialTrace?: (serial: string) => void;
}

export default function UniversalQRScanScreen({ onBack, onOpenSerialTrace }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [scanned, setScanned] = useState<boolean>(false);
  const [lookupResult, setLookupResult] = useState<QrLookupResult | null>(null);
  const [scanError, setScanError] = useState<ScanErrorState | null>(null);
  const [manualCode, setManualCode] = useState<string>('');
  const [showManualModal, setShowManualModal] = useState<boolean>(false);
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [lastScannedText, setLastScannedText] = useState<string>('');
  const isProcessingRef = React.useRef<boolean>(false);

  const barcodeScannerSettings = React.useMemo(
    () => ({
      barcodeTypes: [
        'qr',
        'code128',
        'code39',
        'code93',
        'ean13',
        'ean8',
        'upc_a',
        'upc_e',
        'pdf417',
        'aztec',
        'datamatrix',
      ] as any[],
    }),
    []
  );

  React.useEffect(() => {
    let sub: any;
    try {
      if (CameraView.isModernBarcodeScannerAvailable) {
        sub = CameraView.onModernBarcodeScanned(async (event: any) => {
          try {
            await CameraView.dismissScanner();
          } catch {}
          if (event?.data && !isProcessingRef.current && !lookupResult && !scanError) {
            handleBarcodeScanned(event);
          }
        });
      }
    } catch (e) {
      console.warn('onModernBarcodeScanned not available:', e);
    }
    return () => {
      try {
        sub?.remove?.();
      } catch {}
    };
  }, [lookupResult, scanError]);

  const handleLaunchSystemScanner = async () => {
    try {
      if (CameraView.isModernBarcodeScannerAvailable) {
        await CameraView.launchScanner({
          barcodeTypes: [
            'qr',
            'code128',
            'code39',
            'code93',
            'ean13',
            'ean8',
            'upc_a',
            'upc_e',
            'pdf417',
            'aztec',
            'datamatrix',
          ] as any,
        });
      } else {
        setShowManualModal(true);
      }
    } catch (e: any) {
      setShowManualModal(true);
    }
  };

  const handleBarcodeScanned = async (event: any) => {
    if (isProcessingRef.current || scanned || isLoading || lookupResult || scanError) return;
    const rawData = event?.data || event?.raw || (typeof event === 'string' ? event : '');
    const cleaned = String(rawData).trim();
    if (!cleaned) return;

    isProcessingRef.current = true;
    setScanned(true);

    try {
      Vibration.vibrate(80);
    } catch {}

    setLastScannedText(cleaned);
    await processCode(cleaned);
  };

  const processCode = async (rawCode: string) => {
    const cleaned = rawCode.trim();
    setIsLoading(true);
    setLookupResult(null);
    setScanError(null);
    try {
      const result = await receiptApi.lookupQR(cleaned);
      if (result && (result.data || result.title || result.targetType)) {
        setLookupResult(result.data || result);
        return;
      }
      setScanError({
        type: 'NOT_FOUND',
        code: cleaned,
        message: `Mã "${cleaned}" không tồn tại trong hệ thống.`,
        apiUrl: getApiBaseUrl(),
      });
    } catch (err: any) {
      if (err instanceof QrLookupError) {
        setScanError({
          type: err.errorType,
          code: cleaned,
          message: err.message,
          apiUrl: err.apiUrl,
        });
      } else {
        setScanError({
          type: 'NETWORK_ERROR',
          code: cleaned,
          message: err?.message || 'Không thể kết nối tới máy chủ Backend.',
          apiUrl: getApiBaseUrl(),
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleScanAgain = () => {
    setLookupResult(null);
    setScanError(null);
    setExpandedItems({});
    setLastScannedText('');
    isProcessingRef.current = false;
    setScanned(false);
  };

  const toggleExpandItem = (key: string) => {
    setExpandedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const formatCurrency = (val?: number) => {
    if (val === undefined || val === null) return '0 đ';
    return Number(val).toLocaleString('vi-VN') + ' đ';
  };

  // Helper render badge màu cho từng loại (Đồng bộ chuẩn Tailwind của Web)
  const getBadgeConfig = (targetType?: string) => {
    switch (targetType) {
      case 'RECEIPT':
        return { label: 'PHIẾU NHẬP KHO', bg: '#ecfdf5', text: '#047857', border: '#a7f3d0', icon: 'tray-arrow-down' };
      case 'ISSUE':
        return { label: 'PHIẾU XUẤT KHO', bg: '#f0f9ff', text: '#0369a1', border: '#bae6fd', icon: 'tray-arrow-up' };
      case 'PRODUCT':
        return { label: 'THÔNG TIN SẢN PHẨM', bg: '#faf5ff', text: '#6d28d9', border: '#e9d5ff', icon: 'cube-outline' };
      case 'SERIAL':
        return { label: 'TRUY VẾT SERIAL/IMEI', bg: '#fffbeb', text: '#b45309', border: '#fde68a', icon: 'barcode-scan' };
      default:
        return { label: 'KẾT QUẢ QUÉT QR', bg: '#f1f5f9', text: '#334155', border: '#cbd5e1', icon: 'qrcode' };
    }
  };

  const badge = getBadgeConfig(lookupResult?.targetType);

  return (
    <SafeAreaView style={styles.container}>
      {!permission ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={styles.loadingText}>Đang khởi tạo máy ảnh...</Text>
        </View>
      ) : !permission.granted ? (
        <View style={styles.permissionContainer}>
          <MaterialCommunityIcons name="camera-off" size={64} color="#ef4444" />
          <Text style={styles.permTitle}>Yêu cầu quyền truy cập Camera</Text>
          <Text style={styles.permDesc}>
            Hệ thống cần quyền sử dụng máy ảnh để quét mã QR trên Phiếu nhập, Phiếu xuất và tem Sản phẩm.
          </Text>
          <TouchableOpacity style={styles.permButton} onPress={requestPermission}>
            <Text style={styles.permButtonText}>Cấp Quyền Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.permButton, { backgroundColor: '#2563eb', marginTop: 12 }]}
            onPress={() => setShowManualModal(true)}
          >
            <Text style={styles.permButtonText}>Nhập Mã Thủ Công</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.permBackBtn} onPress={onBack}>
            <Text style={styles.permBackText}>Quay lại trang chủ</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* ================= CAMERA VIEW ================= */
        <View style={styles.cameraWrapper}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={barcodeScannerSettings}
          onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
        />

        {/* Khung ngắm quét mã (Aiming Frame) */}
        <View style={styles.overlay} pointerEvents="box-none">
          <View style={styles.overlayTop}>
            <View style={styles.topBar}>
              <TouchableOpacity style={styles.circleBtn} onPress={onBack}>
                <Ionicons name="arrow-back" size={24} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Quét Tra Cứu QR</Text>
              <TouchableOpacity
                style={[styles.circleBtn, torch && styles.circleBtnActive]}
                onPress={() => setTorch(!torch)}
              >
                <Ionicons name={torch ? 'flash' : 'flash-outline'} size={22} color="#ffffff" />
              </TouchableOpacity>
            </View>

            <Text style={styles.hintText}>
              Hướng camera về mã QR Phiếu Nhập, Phiếu Xuất hoặc Sản Phẩm
            </Text>
          </View>

          {/* Khung quét Laser */}
          <View style={styles.scannerCenter}>
            <View style={styles.scanBox}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
              <View style={styles.scanLaser} />
            </View>

            <View style={[styles.scanStatusPill, scanned && styles.scanStatusPillActive]}>
              <Text style={[styles.scanStatusText, scanned && styles.scanStatusTextActive]}>
                {scanned
                  ? `✓ Đã nhận diện mã: ${lastScannedText}`
                  : '● Đang tự động quét QR & mã vạch...'}
              </Text>
            </View>
          </View>

          {/* Thanh tác vụ dưới camera */}
          <View style={styles.overlayBottom}>
            <View style={styles.quickBar}>
              <TouchableOpacity
                style={[styles.quickBtn, { backgroundColor: '#0369a1' }]}
                onPress={handleLaunchSystemScanner}
              >
                <MaterialCommunityIcons name="crop-free" size={18} color="#ffffff" />
                <Text style={styles.quickBtnText}>Quét iOS</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickBtn}
                onPress={() => setShowManualModal(true)}
              >
                <MaterialCommunityIcons name="keyboard-outline" size={18} color="#ffffff" />
                <Text style={styles.quickBtnText}>Nhập mã</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

          {/* Loading Overlay */}
          {isLoading && (
            <View style={styles.loadingOverlay}>
              <View style={styles.loadingCard}>
                <ActivityIndicator size="large" color="#10b981" />
                <Text style={styles.loadingCardText}>Đang tra cứu dữ liệu...</Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* ================= MODAL HIỂN THỊ CHI TIẾT SAU KHI QUÉT ================= */}
      <Modal visible={!!lookupResult} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View
                style={[
                  styles.typeBadge,
                  {
                    backgroundColor: badge.bg,
                    borderColor: (badge as any).border || '#e2e8f0',
                  },
                ]}
              >
                <MaterialCommunityIcons name={badge.icon as any} size={16} color={badge.text} />
                <Text style={[styles.typeBadgeText, { color: badge.text }]}>{badge.label}</Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={handleScanAgain}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {/* Tiêu đề chính */}
              <View style={styles.titleCard}>
                <Text style={styles.titleText}>{lookupResult?.title}</Text>
                {lookupResult?.subtitle && (
                  <Text style={styles.subtitleText}>{lookupResult.subtitle}</Text>
                )}
                {lookupResult?.status && (
                  <View style={styles.statusPill}>
                    <Text style={styles.statusPillText}>Trạng thái: {lookupResult.status}</Text>
                  </View>
                )}
              </View>

              {/* ===== CHI TIẾT PHIẾU NHẬP HOẶC PHIẾU XUẤT ===== */}
              {(lookupResult?.targetType === 'RECEIPT' || lookupResult?.targetType === 'ISSUE') && (
                <View>
                  {/* Thông tin chứng từ */}
                  <View style={styles.infoGrid}>
                    <View style={styles.infoCol}>
                      <Text style={styles.infoLabel}>Mã phiếu</Text>
                      <Text style={styles.infoValue}>{lookupResult.details?.code || lookupResult.code}</Text>
                    </View>
                    <View style={styles.infoCol}>
                      <Text style={styles.infoLabel}>Ngày tạo</Text>
                      <Text style={styles.infoValue}>
                        {lookupResult.details?.createdAt
                          ? String(lookupResult.details.createdAt).slice(0, 10)
                          : 'Hôm nay'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.infoGrid}>
                    <View style={styles.infoCol}>
                      <Text style={styles.infoLabel}>Người lập</Text>
                      <Text style={styles.infoValue}>{lookupResult.details?.createdByName || 'Thủ kho'}</Text>
                    </View>
                    <View style={styles.infoCol}>
                      <Text style={styles.infoLabel}>Người duyệt</Text>
                      <Text style={styles.infoValue}>{lookupResult.details?.approvedByName || 'Quản lý kho'}</Text>
                    </View>
                  </View>

                  {lookupResult.details?.totalAmount !== undefined && (
                    <View style={styles.summaryBar}>
                      <Text style={styles.summaryLabel}>
                        Tổng số lượng: <Text style={styles.summaryBold}>{lookupResult.details?.totalQuantity || 0} máy</Text>
                      </Text>
                      <Text style={styles.summaryAmount}>
                        {formatCurrency(lookupResult.details?.totalAmount)}
                      </Text>
                    </View>
                  )}

                  {/* Danh sách các sản phẩm và dải IMEI */}
                  <Text style={styles.sectionTitle}>
                    DANH SÁCH THIẾT BỊ ({lookupResult.details?.details?.length || 0} mục)
                  </Text>

                  {lookupResult.details?.details?.map((item: any, idx: number) => {
                    const isExpanded = !!expandedItems[`item_${idx}`];
                    const imeis = item.imeiSerials || item.serials || [];
                    return (
                      <View key={idx} style={styles.itemCard}>
                        <View style={styles.itemHeader}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.itemName}>{item.productName || item.productSku}</Text>
                            <Text style={styles.itemSku}>SKU: {item.productSku || item.sku}</Text>
                          </View>
                          <View style={styles.itemQtyBadge}>
                            <Text style={styles.itemQtyText}>SL: {item.quantity || 1}</Text>
                          </View>
                        </View>

                        <View style={styles.itemPriceRow}>
                          <Text style={styles.itemPriceLabel}>Đơn giá:</Text>
                          <Text style={styles.itemPriceVal}>{formatCurrency(item.unitPrice)}</Text>
                        </View>

                        {/* Nút mở rộng xem dải IMEI */}
                        {imeis.length > 0 && (
                          <TouchableOpacity
                            style={styles.imeiToggleBtn}
                            onPress={() => toggleExpandItem(`item_${idx}`)}
                          >
                            <MaterialCommunityIcons
                              name={isExpanded ? 'chevron-up' : 'chevron-down'}
                              size={18}
                              color="#10b981"
                            />
                            <Text style={styles.imeiToggleText}>
                              {isExpanded
                                ? `Ẩn danh sách ${imeis.length} mã Serial/IMEI`
                                : `Xem ${imeis.length} mã Serial/IMEI kèm theo`}
                            </Text>
                          </TouchableOpacity>
                        )}

                        {/* Danh sách mã IMEI/Serial (bấm để truy vết nguồn gốc) */}
                        {isExpanded && imeis.length > 0 && (
                          <View style={styles.imeiListWrapper}>
                            {imeis.map((imei: string, iIdx: number) => (
                              <TouchableOpacity
                                key={iIdx}
                                style={styles.imeiPill}
                                onPress={() => {
                                  if (onOpenSerialTrace) {
                                    handleScanAgain();
                                    onOpenSerialTrace(imei);
                                  } else {
                                    processCode(`SERIAL:${imei}`);
                                  }
                                }}
                                activeOpacity={0.75}
                              >
                                <Text style={styles.imeiIndex}>#{iIdx + 1}</Text>
                                <Text style={styles.imeiCode}>{imei}</Text>
                                <Ionicons name="search" size={11} color="#2563eb" />
                              </TouchableOpacity>
                            ))}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}

              {/* ===== CHI TIẾT SẢN PHẨM ===== */}
              {lookupResult?.targetType === 'PRODUCT' && (
                <View>
                  <View style={styles.productStatCard}>
                    <View style={styles.statBox}>
                      <Text style={styles.statLabel}>Tồn Kho Hiện Tại</Text>
                      <Text style={[styles.statValue, { color: '#10b981' }]}>
                        {lookupResult.details?.stock ?? 0}
                      </Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statLabel}>Giá Nhập Cơ Bản</Text>
                      <Text style={styles.statValue}>
                        {formatCurrency(lookupResult.details?.importPrice)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Danh mục:</Text>
                    <Text style={styles.infoValue}>{lookupResult.details?.categoryName || 'Thiết bị'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Quản lý Serial/IMEI:</Text>
                    <Text style={styles.infoValue}>
                      {lookupResult.details?.requireImei ? 'Có (100% từng máy)' : 'Không'}
                    </Text>
                  </View>
                  {lookupResult.details?.description && (
                    <View style={styles.descBox}>
                      <Text style={styles.descLabel}>Mô tả thiết bị:</Text>
                      <Text style={styles.descText}>{lookupResult.details?.description}</Text>
                    </View>
                  )}

                  {/* Dải Serial sẵn sàng trong kho (bấm để truy vết) */}
                  {lookupResult.availableSerials && lookupResult.availableSerials.length > 0 && (
                    <View style={{ marginTop: 16 }}>
                      <Text style={styles.sectionTitle}>
                        SERIAL/IMEI TRONG KHO ({lookupResult.availableSerials.length} mã • bấm để truy vết)
                      </Text>
                      <View style={styles.imeiListWrapper}>
                        {lookupResult.availableSerials.map((s, idx) => (
                          <TouchableOpacity
                            key={idx}
                            style={styles.imeiPill}
                            onPress={() => {
                              if (onOpenSerialTrace) {
                                handleScanAgain();
                                onOpenSerialTrace(s);
                              } else {
                                processCode(`SERIAL:${s}`);
                              }
                            }}
                            activeOpacity={0.75}
                          >
                            <Text style={styles.imeiIndex}>#{idx + 1}</Text>
                            <Text style={styles.imeiCode}>{s}</Text>
                            <Ionicons name="search" size={11} color="#2563eb" />
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              )}

              {/* ===== TRUY VẾT SERIAL/IMEI ===== */}
              {lookupResult?.targetType === 'SERIAL' && lookupResult.details && (
                <SerialTraceResultView data={lookupResult.details} />
              )}
            </ScrollView>

            {/* Footer Button: Quét tiếp */}
            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.scanNextBtn} onPress={handleScanAgain}>
                <MaterialCommunityIcons name="qrcode-scan" size={20} color="#ffffff" />
                <Text style={styles.scanNextBtnText}>Quét Tiếp Mã Khác</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL KHÔNG TÌM THẤY / LỖI KẾT NỐI ================= */}
      <Modal visible={!!scanError} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View
                style={[
                  styles.typeBadge,
                  scanError?.type === 'NOT_FOUND'
                    ? { backgroundColor: '#fef2f2', borderColor: '#fecaca' }
                    : { backgroundColor: '#fffbeb', borderColor: '#fde68a' },
                ]}
              >
                <MaterialCommunityIcons
                  name={scanError?.type === 'NOT_FOUND' ? 'alert-circle-outline' : 'wifi-off'}
                  size={16}
                  color={scanError?.type === 'NOT_FOUND' ? '#dc2626' : '#d97706'}
                />
                <Text
                  style={[
                    styles.typeBadgeText,
                    { color: scanError?.type === 'NOT_FOUND' ? '#dc2626' : '#b45309' },
                  ]}
                >
                  {scanError?.type === 'NOT_FOUND'
                    ? 'KHÔNG TÌM THẤY MÃ'
                    : scanError?.type === 'TIMEOUT' || scanError?.type === 'NETWORK_ERROR'
                    ? 'LỖI KẾT NỐI MÁY CHỦ'
                    : 'LỖI TRA CỨU'}
                </Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={handleScanAgain}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.errorBody}>
              <View
                style={[
                  styles.errorIconCircle,
                  {
                    backgroundColor:
                      scanError?.type === 'NOT_FOUND' ? '#fee2e2' : '#fef3c7',
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={scanError?.type === 'NOT_FOUND' ? 'barcode-off' : 'server-network-off'}
                  size={36}
                  color={scanError?.type === 'NOT_FOUND' ? '#dc2626' : '#d97706'}
                />
              </View>

              <Text style={styles.errorTitle}>
                {scanError?.type === 'NOT_FOUND'
                  ? 'Mã không có trong hệ thống'
                  : scanError?.type === 'SERVER_ERROR'
                  ? 'Lỗi tra cứu từ máy chủ'
                  : 'Không thể kết nối Backend'}
              </Text>

              <View style={styles.errorCodeBox}>
                <Text style={styles.errorCodeLabel}>Mã đã quét:</Text>
                <Text style={styles.errorCodeText}>{scanError?.code}</Text>
              </View>

              <Text style={styles.errorMessage}>{scanError?.message}</Text>

              {(scanError?.type === 'TIMEOUT' || scanError?.type === 'NETWORK_ERROR') && (
                <View style={styles.errorHintBox}>
                  <Text style={styles.errorHintTitle}>Kiểm tra nhanh:</Text>
                  <Text style={styles.errorHintText}>
                    • API hiện tại: {scanError.apiUrl}{'\n'}
                    • Đảm bảo Spring Boot Backend đang chạy cổng 8080{'\n'}
                    • Điện thoại và máy tính dùng chung mạng Wi-Fi{'\n'}
                    • Mở cổng TCP 8080 trên Windows Firewall nếu bị chặn
                  </Text>
                </View>
              )}
            </View>

            <View style={[styles.modalFooter, styles.errorFooterRow]}>
              {(scanError?.type === 'TIMEOUT' ||
                scanError?.type === 'NETWORK_ERROR' ||
                scanError?.type === 'SERVER_ERROR') && (
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => {
                    if (scanError?.code) {
                      processCode(scanError.code);
                    }
                  }}
                >
                  <Ionicons name="refresh" size={18} color="#0f172a" />
                  <Text style={styles.retryBtnText}>Thử Lại</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.scanNextBtn, { flex: 1 }]}
                onPress={handleScanAgain}
              >
                <MaterialCommunityIcons name="qrcode-scan" size={20} color="#ffffff" />
                <Text style={styles.scanNextBtnText}>Quét Tiếp Mã Khác</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL NHẬP MÃ THỦ CÔNG ================= */}
      <Modal visible={showManualModal} animationType="fade" transparent>
        <View style={styles.manualBackdrop}>
          <View style={styles.manualCard}>
            <View style={styles.manualHeader}>
              <Text style={styles.manualTitle}>Nhập mã tra cứu</Text>
              <TouchableOpacity onPress={() => setShowManualModal(false)}>
                <Ionicons name="close" size={22} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.manualDesc}>
              Nhập mã Phiếu nhập (PNK-...), Phiếu xuất (PXK-...), Mã SKU sản phẩm hoặc mã Serial/IMEI.
            </Text>

            <TextInput
              style={styles.manualInput}
              placeholder="VD: PNK-202611-001 hoặc SP001"
              placeholderTextColor="#64748b"
              value={manualCode}
              onChangeText={setManualCode}
              autoCapitalize="characters"
              autoFocus
            />

            <View style={styles.manualActions}>
              <TouchableOpacity
                style={styles.manualCancelBtn}
                onPress={() => setShowManualModal(false)}
              >
                <Text style={styles.manualCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.manualSubmitBtn}
                onPress={() => {
                  const trimmed = manualCode.trim();
                  setShowManualModal(false);
                  if (trimmed) {
                    isProcessingRef.current = true;
                    setScanned(true);
                    setLastScannedText(trimmed);
                    setManualCode('');
                    processCode(trimmed);
                  }
                }}
              >
                <Text style={styles.manualSubmitText}>Tra cứu ngay</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1329',
  },
  cameraWrapper: {
    flex: 1,
    position: 'relative',
  },
  overlay: {
    ...(StyleSheet.absoluteFill as any),
    justifyContent: 'space-between',
  },
  overlayTop: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 20,
    backgroundColor: 'rgba(11, 19, 41, 0.75)',
    alignItems: 'center',
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleBtnActive: {
    backgroundColor: '#10b981',
  },
  hintText: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    maxWidth: '85%',
  },
  scannerCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanBox: {
    width: 250,
    height: 250,
    position: 'relative',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 16,
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: '#10b981',
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 12 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 12 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 12 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 12 },
  scanLaser: {
    position: 'absolute',
    top: '50%',
    left: '5%',
    right: '5%',
    height: 2,
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  scanStatusPill: {
    marginTop: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  scanStatusPillActive: {
    backgroundColor: '#064e3b',
    borderColor: '#10b981',
  },
  scanStatusText: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  scanStatusTextActive: {
    color: '#34d399',
    fontWeight: '700',
  },
  overlayBottom: {
    padding: 16,
    backgroundColor: 'rgba(11, 19, 41, 0.85)',
  },
  quickBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 8,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    gap: 6,
  },
  quickBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0b1329',
  },
  loadingText: {
    marginTop: 12,
    color: '#94a3b8',
    fontSize: 14,
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#0b1329',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  permTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    marginTop: 16,
    textAlign: 'center',
  },
  permDesc: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  permButton: {
    marginTop: 24,
    backgroundColor: '#10b981',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 10,
  },
  permButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  permBackBtn: {
    marginTop: 14,
  },
  permBackText: {
    color: '#64748b',
    fontSize: 13,
  },
  loadingOverlay: {
    ...(StyleSheet.absoluteFill as any),
    backgroundColor: 'rgba(11, 19, 41, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingCard: {
    backgroundColor: '#1e293b',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    gap: 12,
  },
  loadingCardText: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '600',
  },
  // ================= MODAL RESULT STYLES (SYNCHRONIZED WITH WEB DESIGN) =================
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff', // White sheet matching web
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: 24,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalScroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  titleCard: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  titleText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  subtitleText: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
  },
  statusPill: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  statusPillText: {
    fontSize: 11,
    color: '#047857',
    fontWeight: '700',
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  infoCol: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  infoLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 13,
    color: '#0f172a',
    fontWeight: '700',
    marginTop: 2,
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    padding: 14,
    borderRadius: 12,
    marginTop: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#065f46',
  },
  summaryBold: {
    fontWeight: '800',
    color: '#047857',
  },
  summaryAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: '#059669',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.8,
    marginBottom: 10,
    marginTop: 6,
    textTransform: 'uppercase',
  },
  itemCard: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  itemSku: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  itemQtyBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  itemQtyText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  itemPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  itemPriceLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  itemPriceVal: {
    fontSize: 12,
    color: '#0f172a',
    fontWeight: '700',
  },
  imeiToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  imeiToggleText: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '700',
  },
  imeiListWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  imeiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  imeiIndex: {
    fontSize: 10,
    color: '#94a3b8',
  },
  imeiCode: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: '#0f172a',
    fontWeight: '700',
  },
  productStatCard: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 4,
  },
  descBox: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  descLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
  },
  descText: {
    fontSize: 12,
    color: '#334155',
    marginTop: 3,
    lineHeight: 18,
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  scanNextBtn: {
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  scanNextBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.3,
  },
  // Manual Modal Styles
  manualBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  manualCard: {
    backgroundColor: '#ffffff',
    width: '100%',
    maxWidth: 360,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  manualHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  manualTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  manualDesc: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 16,
    lineHeight: 18,
  },
  manualInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#0f172a',
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginBottom: 16,
  },
  manualActions: {
    flexDirection: 'row',
    gap: 10,
  },
  manualCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  manualCancelText: {
    color: '#475569',
    fontWeight: '600',
    fontSize: 13,
  },
  manualSubmitBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#2563eb',
    alignItems: 'center',
  },
  manualSubmitText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  // Error / Not Found Modal Styles
  errorBody: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 16,
    alignItems: 'center',
  },
  errorIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 12,
  },
  errorCodeBox: {
    width: '100%',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  errorCodeLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
    marginBottom: 2,
  },
  errorCodeText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  errorMessage: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
  errorHintBox: {
    width: '100%',
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
  },
  errorHintTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400e',
    marginBottom: 4,
  },
  errorHintText: {
    fontSize: 11,
    color: '#78350f',
    lineHeight: 18,
  },
  errorFooterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  retryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
});

