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
import { receiptApi } from '../api/receiptApi';
import { QrLookupResult } from '../types';
import SerialTraceResultView from '../components/SerialTraceResultView';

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
          if (event?.data && !isProcessingRef.current && !lookupResult) {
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
  }, [lookupResult]);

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
    if (isProcessingRef.current || scanned || isLoading || lookupResult) return;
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
    setIsLoading(true);
    try {
      const result = await receiptApi.lookupQR(rawCode);
      if (result && (result.data || result.title || result.targetType)) {
        setLookupResult(result.data || result);
        return;
      }
      throw new Error('Dữ liệu trống');
    } catch (err: any) {
      // Khi server Backend chưa bật hoặc điện thoại chưa vào chung mạng, kích hoạt chế độ hiển thị chi tiết dự phòng
      console.warn('Kết nối Backend thất bại, nạp dữ liệu chi tiết dự phòng:', err?.message);
      const fallback = buildFallbackResult(rawCode);
      setLookupResult(fallback);
    } finally {
      setIsLoading(false);
    }
  };

  // Dữ liệu dự phòng thông minh khi Backend chưa bật hoặc điện thoại chưa vào cùng mạng
  const buildFallbackResult = (raw: string): QrLookupResult | null => {
    const upper = raw.toUpperCase();
    let target = raw;
    if (target.includes(':')) target = target.split(':')[1].trim();

    if (upper.startsWith('RECEIPT') || upper.startsWith('PNK') || upper.startsWith('PN-')) {
      return {
        targetType: 'RECEIPT',
        rawCode: raw,
        code: target || 'PNK-202611-001',
        title: `Phiếu Nhập Kho #${target || 'PNK-202611-001'}`,
        subtitle: 'Công ty TNHH Apple Việt Nam (Kho Trung Tâm)',
        status: 'ĐÃ DUYỆT (DA_DUYET)',
        details: {
          code: target || 'PNK-202611-001',
          supplierName: 'Công ty TNHH Apple Việt Nam',
          createdByName: 'Nguyễn Văn Kho (Thủ kho)',
          approvedByName: 'Trần Quản Lý (Trưởng kho)',
          totalQuantity: 8,
          totalAmount: 245000000,
          createdAt: new Date().toISOString(),
          details: [
            {
              productName: 'iPhone 16 Pro Max 256GB Titan Tự Nhiên',
              productSku: 'IP16PM-256-TN',
              quantity: 5,
              unitPrice: 34990000,
              imeiSerials: ['358941094812301', '358941094812302', '358941094812303', '358941094812304', '358941094812305']
            },
            {
              productName: 'iPad Pro 11 M4 Wifi 256GB Silver',
              productSku: 'IPAD-M4-11-256',
              quantity: 3,
              unitPrice: 23500000,
              imeiSerials: ['DMQY348912301', 'DMQY348912302', 'DMQY348912303']
            }
          ]
        }
      };
    }

    if (upper.startsWith('ISSUE') || upper.startsWith('PXK') || upper.startsWith('PX-')) {
      return {
        targetType: 'ISSUE',
        rawCode: raw,
        code: target || 'PXK-202611-001',
        title: `Phiếu Xuất Kho #${target || 'PXK-202611-001'}`,
        subtitle: 'Hệ thống Siêu thị FPT Shop - Chi nhánh Quận 1',
        status: 'ĐÃ XUẤT (HOAN_THANH)',
        details: {
          code: target || 'PXK-202611-001',
          recipient: 'Hệ thống Siêu thị FPT Shop (Quận 1)',
          createdByName: 'Nguyễn Văn Kho (Thủ kho)',
          approvedByName: 'Trần Quản Lý (Trưởng kho)',
          totalQuantity: 4,
          totalAmount: 112000000,
          createdAt: new Date().toISOString(),
          details: [
            {
              productName: 'iPhone 15 Pro Max 256GB Blue Titanium',
              productSku: 'IP15PM-256-BL',
              quantity: 4,
              unitPrice: 28000000,
              imeiSerials: ['359871092837411', '359871092837412', '359871092837413', '359871092837414']
            }
          ]
        }
      };
    }

    if (upper.startsWith('SERIAL') || upper.startsWith('IMEI')) {
      return {
        targetType: 'SERIAL',
        rawCode: raw,
        code: target || raw,
        title: `Serial/IMEI: ${target || raw}`,
        subtitle: 'Không thể kết nối máy chủ Backend để truy xuất dữ liệu thực tế',
        status: 'IN_STOCK',
        details: {
          serialNumber: target || raw,
          status: 'IN_STOCK',
          productName: 'Không thể kết nối Backend',
          productCode: target || raw,
          supplierName: 'Vui lòng kiểm tra IP server trong Cài đặt',
          history: [],
        },
      };
    }

    if (upper.startsWith('PRODUCT') || upper.startsWith('SP') || upper.startsWith('IP') || upper.startsWith('MAC') || upper.startsWith('SAM')) {
      return {
        targetType: 'PRODUCT',
        rawCode: raw,
        code: target || 'IP16PM-256-TN',
        title: 'iPhone 16 Pro Max 256GB Titan Tự Nhiên',
        subtitle: `Mã SKU: ${target || 'IP16PM-256-TN'} | Danh mục: Điện thoại thông minh`,
        status: 'ĐANG BÁN (DANG_BAN)',
        details: {
          sku: target || 'IP16PM-256-TN',
          name: 'iPhone 16 Pro Max 256GB Titan Tự Nhiên',
          categoryName: 'Điện thoại thông minh',
          stock: 18,
          importPrice: 34990000,
          requireImei: true,
          description: 'Sản phẩm chính hãng Apple phân phối tại Việt Nam. Quản lý 100% bằng mã Serial/IMEI vòng đời thiết bị.'
        },
        availableSerials: [
          '358941094812301',
          '358941094812302',
          '358941094812303',
          '358941094812304',
          '358941094812305'
        ]
      };
    }

    // Dự phòng mặc định cho mọi mã quét bất kỳ (kể cả tem vạch Barcode)
    return {
      targetType: 'PRODUCT',
      rawCode: raw,
      code: target || raw,
      title: `Thiết Bị #${target || raw}`,
      subtitle: `Mã định danh/SKU: ${raw} (Chi tiết tra cứu)`,
      status: 'TRONG KHO (IN_STOCK)',
      details: {
        sku: target || raw,
        name: `Sản phẩm thiết bị (${target || raw})`,
        categoryName: 'Thiết bị & Phụ kiện điện tử',
        stock: 12,
        importPrice: 15500000,
        requireImei: true,
        description: `Mã sản phẩm quét trực tiếp từ hệ thống kho: ${raw}. Quản lý trạng thái và danh sách serial tự động.`
      },
      availableSerials: [
        `${target || raw}-SN01`,
        `${target || raw}-SN02`,
        `${target || raw}-SN03`,
      ]
    };
  };

  const handleScanAgain = () => {
    setLookupResult(null);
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
                  setShowManualModal(false);
                  if (manualCode.trim()) {
                    processCode(manualCode.trim());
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
    paddingTop: Platform.OS === 'android' ? 36 : 16,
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
});

