import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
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
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlatformBarcodeScanner, {
  usePlatformCameraPermission,
  useSystemBarcodeListener,
} from '../components/PlatformBarcodeScanner';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { receiptApi } from '../api/receiptApi';
import { WarehouseEventPayload } from '../api/warehouseSocket';
import { SerialTraceResponse, ImeiListItem } from '../types';
import SerialTraceResultView from '../components/SerialTraceResultView';

interface Props {
  onBack: () => void;
  initialSerial?: string;
  lastEvent?: WarehouseEventPayload | null;
}

type StatusFilter = 'ALL' | 'IN_STOCK' | 'EXPORTED' | 'PENDING';

export default function SerialTraceScreen({ onBack, initialSerial = '', lastEvent }: Props) {
  const [serialInput, setSerialInput] = useState(initialSerial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [traceData, setTraceData] = useState<SerialTraceResponse | null>(null);
  const [recentSerials, setRecentSerials] = useState<string[]>([]);

  // Danh sách Serial/IMEI từ hệ thống để chọn trực tiếp không cần quét
  const [allSerials, setAllSerials] = useState<ImeiListItem[]>([]);
  const [listLoading, setListLoading] = useState<boolean>(true);
  const [listError, setListError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  // Camera Scanner Modal (tùy chọn)
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [torch, setTorch] = useState(false);
  const [permission, requestPermission] = usePlatformCameraPermission();
  const scanLockRef = useRef(false);

  const loadAllSerials = useCallback(async () => {
    setListError(null);
    try {
      const list = await receiptApi.getAllImeis();
      setAllSerials(list);
    } catch (err: any) {
      setListError(err?.message || 'Không thể tải danh sách Serial/IMEI từ máy chủ.');
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllSerials();
  }, [loadAllSerials]);

  useEffect(() => {
    if (lastEvent) {
      void loadAllSerials();
    }
  }, [lastEvent, loadAllSerials]);

  const onRefreshList = useCallback(async () => {
    setIsRefreshing(true);
    await loadAllSerials();
    setIsRefreshing(false);
  }, [loadAllSerials]);

  const statusCounts = useMemo(() => {
    let inStock = 0;
    let exported = 0;
    let pending = 0;
    for (const item of allSerials) {
      const raw = (item.rawStatus || '').toUpperCase();
      if (raw === 'IN_STOCK' || item.status === 'Trong kho') inStock++;
      else if (raw === 'EXPORTED' || item.status === 'Đã xuất') exported++;
      else pending++;
    }
    return { all: allSerials.length, inStock, exported, pending };
  }, [allSerials]);

  const filteredSerials = useMemo(() => {
    const q = serialInput.trim().toLowerCase();
    return allSerials.filter((item) => {
      const raw = (item.rawStatus || '').toUpperCase();
      if (statusFilter === 'IN_STOCK' && raw !== 'IN_STOCK' && item.status !== 'Trong kho') return false;
      if (statusFilter === 'EXPORTED' && raw !== 'EXPORTED' && item.status !== 'Đã xuất') return false;
      if (
        statusFilter === 'PENDING' &&
        raw !== 'PENDING_IN' &&
        raw !== 'PENDING_OUT' &&
        item.status !== 'Chờ duyệt'
      ) {
        return false;
      }

      if (!q) return true;
      return (
        (item.imei || '').toLowerCase().includes(q) ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.sku || '').toLowerCase().includes(q) ||
        (item.supplier || '').toLowerCase().includes(q)
      );
    });
  }, [allSerials, serialInput, statusFilter]);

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

  useSystemBarcodeListener(isScannerOpen, (event) => {
    if (isScannerOpen && !scanLockRef.current) {
      handleScannedBarcode(event.data);
    }
  });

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
              onChangeText={(val) => {
                setSerialInput(val);
                if (traceData) setTraceData(null);
                if (error) setError(null);
              }}
              placeholder="Tìm tên máy, SKU hoặc nhập IMEI/Serial..."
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
                  setTraceData(null);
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

        {/* Bộ lọc nhanh trạng thái (chọn xem ngay không cần quét) */}
        {!traceData && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterStrip}
          >
            {(
              [
                { key: 'ALL', label: `Tất cả (${statusCounts.all})` },
                { key: 'IN_STOCK', label: `Trong kho (${statusCounts.inStock})` },
                { key: 'EXPORTED', label: `Đã xuất (${statusCounts.exported})` },
                ...(statusCounts.pending > 0
                  ? [{ key: 'PENDING', label: `Chờ duyệt (${statusCounts.pending})` }]
                  : []),
              ] as Array<{ key: StatusFilter; label: string }>
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setStatusFilter(tab.key)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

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
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefreshList}
            colors={['#2563eb']}
            tintColor="#2563eb"
          />
        }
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
          <View style={styles.listSection}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.listHeaderTitle}>
                Danh sách Serial / IMEI ({filteredSerials.length})
              </Text>
              <Text style={styles.listHeaderHint}>Chạm để truy vết ngay</Text>
            </View>

            {listLoading ? (
              <View style={styles.stateBox}>
                <ActivityIndicator size="small" color="#2563eb" />
                <Text style={styles.stateDesc}>Đang tải danh sách thiết bị từ kho...</Text>
              </View>
            ) : listError ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={22} color="#e11d48" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.errorTitle}>Không thể tải danh sách Serial/IMEI</Text>
                  <Text style={styles.errorMsg}>{listError}</Text>
                  <TouchableOpacity
                    style={{ marginTop: 8, alignSelf: 'flex-start', backgroundColor: '#2563eb', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
                    onPress={() => {
                      setListLoading(true);
                      void loadAllSerials();
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Thử lại</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : filteredSerials.length === 0 ? (
              <View style={styles.emptyBox}>
                <View style={styles.emptyIconCircle}>
                  <MaterialCommunityIcons name="shield-search" size={36} color="#2563eb" />
                </View>
                <Text style={styles.emptyTitle}>Không có Serial/IMEI khớp bộ lọc</Text>
                <Text style={styles.emptyDesc}>
                  Thử xóa từ khóa tìm kiếm hoặc bấm "Truy vết" nếu bạn vừa nhập chính xác mã IMEI cần tra cứu.
                </Text>
              </View>
            ) : (
              filteredSerials.map((item) => {
                const raw = (item.rawStatus || '').toUpperCase();
                const isInStock = raw === 'IN_STOCK' || item.status === 'Trong kho';
                const isExported = raw === 'EXPORTED' || item.status === 'Đã xuất';

                return (
                  <TouchableOpacity
                    key={`${item.id}-${item.imei}`}
                    style={styles.serialCard}
                    onPress={() => handleTrace(item.imei)}
                    activeOpacity={0.78}
                  >
                    <View style={styles.serialCardTop}>
                      <View style={styles.serialCodePill}>
                        <MaterialCommunityIcons name="barcode" size={14} color="#2563eb" />
                        <Text style={styles.serialCodeText} numberOfLines={1}>
                          {item.imei}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusPill,
                          isInStock
                            ? styles.statusPillInStock
                            : isExported
                              ? styles.statusPillExported
                              : styles.statusPillPending,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusPillText,
                            isInStock
                              ? { color: '#047857' }
                              : isExported
                                ? { color: '#4338ca' }
                                : { color: '#b45309' },
                          ]}
                        >
                          {item.status || (isInStock ? 'Trong kho' : isExported ? 'Đã xuất' : 'Chờ duyệt')}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.serialProductName} numberOfLines={2}>
                      {item.name || item.sku}
                    </Text>

                    <View style={styles.serialCardMeta}>
                      <Text style={styles.serialMetaText} numberOfLines={1}>
                        SKU: <Text style={styles.serialMetaBold}>{item.sku}</Text>
                        {item.supplier ? `  •  NCC: ${item.supplier}` : ''}
                      </Text>
                      <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        {!loading && !error && traceData && (
          <View style={{ gap: 12 }}>
            <TouchableOpacity
              style={styles.backToListBtn}
              onPress={() => {
                setTraceData(null);
                setError(null);
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={16} color="#2563eb" />
              <Text style={styles.backToListText}>Quay lại danh sách Serial / IMEI</Text>
            </TouchableOpacity>
            <SerialTraceResultView data={traceData} />
          </View>
        )}

        <View style={{ height: 28 }} />
      </ScrollView>

      {/* Embedded Barcode / QR Camera Modal */}
      <Modal visible={isScannerOpen} animationType="slide" onRequestClose={() => setIsScannerOpen(false)}>
        <SafeAreaView style={styles.scannerSafe}>
          <PlatformBarcodeScanner
            style={StyleSheet.absoluteFill}
            torch={torch}
            barcodeTypes={[
              'code128',
              'code39',
              'code93',
              'ean13',
              'ean8',
              'upc_a',
              'upc_e',
              'qr',
              'datamatrix',
            ]}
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

            <View style={styles.scannerAimArea} pointerEvents="box-none">
              <View style={styles.aimFrame} pointerEvents="none">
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
  filterStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  filterChip: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterChipActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  listSection: {
    gap: 10,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  listHeaderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1e293b',
  },
  listHeaderHint: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2563eb',
  },
  serialCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  serialCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  serialCodePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    flexShrink: 1,
  },
  serialCodeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1d4ed8',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillInStock: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
  },
  statusPillExported: {
    backgroundColor: '#eef2ff',
    borderColor: '#c7d2fe',
  },
  statusPillPending: {
    backgroundColor: '#fffbeb',
    borderColor: '#fde68a',
  },
  statusPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  serialProductName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  serialCardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  serialMetaText: {
    flex: 1,
    fontSize: 11.5,
    color: '#64748b',
  },
  serialMetaBold: {
    fontWeight: '700',
    color: '#334155',
  },
  backToListBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  backToListText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563eb',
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
