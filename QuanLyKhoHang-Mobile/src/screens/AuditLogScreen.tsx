import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Platform,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { auditLogApi } from '../api/auditLogApi';
import { WarehouseEventPayload } from '../api/warehouseSocket';
import { AuditLogItem, User } from '../types';

interface Props {
  currentUser: User;
  lastEvent?: WarehouseEventPayload | null;
  onBack: () => void;
  onOpenSerialTrace?: (serial: string) => void;
}

type LogCategory = 'NHAP_KHO' | 'XUAT_KHO' | 'DANG_NHAP' | 'DIEU_CHINH';
type FilterAction = 'ALL' | LogCategory;

function classifyLogAction(action?: string, entityType?: string): LogCategory {
  const act = (action || '').toUpperCase();
  const ent = (entityType || '').toUpperCase();
  if (ent === 'AUTH' || act.includes('DANG_NHAP') || act.includes('LOGIN')) {
    return 'DANG_NHAP';
  }
  if (act === 'NHAP_KHO' || act.includes('NHAP_KHO') || act.includes('RECEIPT')) {
    return 'NHAP_KHO';
  }
  if (act === 'XUAT_KHO' || act.includes('XUAT_KHO') || act.includes('ISSUE')) {
    return 'XUAT_KHO';
  }
  return 'DIEU_CHINH';
}

function getCategoryMeta(category: LogCategory) {
  switch (category) {
    case 'NHAP_KHO':
      return {
        label: 'NHẬP KHO',
        accent: '#10b981',
        badgeBg: '#ecfdf5',
        badgeBorder: '#a7f3d0',
        badgeText: '#047857',
        icon: 'arrow-bottom-left' as const,
      };
    case 'XUAT_KHO':
      return {
        label: 'XUẤT KHO',
        accent: '#4f46e5',
        badgeBg: '#eef2ff',
        badgeBorder: '#c7d2fe',
        badgeText: '#4338ca',
        icon: 'arrow-top-right' as const,
      };
    case 'DANG_NHAP':
      return {
        label: 'ĐĂNG NHẬP',
        accent: '#0284c7',
        badgeBg: '#f0f9ff',
        badgeBorder: '#bae6fd',
        badgeText: '#0369a1',
        icon: 'login' as const,
      };
    default:
      return {
        label: 'BIẾN ĐỘNG',
        accent: '#d97706',
        badgeBg: '#fffbeb',
        badgeBorder: '#fde68a',
        badgeText: '#b45309',
        icon: 'refresh' as const,
      };
  }
}

function formatLogTime(iso?: string | null): string {
  if (!iso) return 'Vừa xong';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return `${d.toLocaleTimeString('vi-VN')} • ${d.toLocaleDateString('vi-VN')}`;
}

function getLogKey(item: AuditLogItem, idx: number): string {
  return `${item.entityType || 'LOG'}-${item.id}-${item.createdAt || idx}`;
}

export default function AuditLogScreen({
  currentUser,
  lastEvent,
  onBack,
  onOpenSerialTrace,
}: Props) {
  const isManager = currentUser?.role === 'QUAN_LY_KHO';

  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterAction, setFilterAction] = useState<FilterAction>('ALL');
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const [visibleCount, setVisibleCount] = useState<number>(25);

  const loadLogs = useCallback(async () => {
    if (!isManager) {
      setLoading(false);
      setError('Chỉ tài khoản Quản lý kho mới có quyền xem nhật ký thao tác.');
      return;
    }
    setError(null);
    try {
      const data = await auditLogApi.getAll();
      setLogs(data);
    } catch (err: any) {
      setError(err?.message || 'Không thể tải nhật ký thao tác.');
    } finally {
      setLoading(false);
    }
  }, [isManager]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    if (lastEvent && isManager) {
      void loadLogs();
    }
  }, [lastEvent, isManager, loadLogs]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadLogs();
    setIsRefreshing(false);
  }, [loadLogs]);

  const stats = useMemo(() => {
    let receiptCount = 0;
    let issueCount = 0;
    let loginCount = 0;
    let otherCount = 0;

    for (const item of logs) {
      const cat = classifyLogAction(item.action, item.entityType);
      if (cat === 'NHAP_KHO') receiptCount++;
      else if (cat === 'XUAT_KHO') issueCount++;
      else if (cat === 'DANG_NHAP') loginCount++;
      else otherCount++;
    }

    return {
      total: logs.length,
      receiptCount,
      issueCount,
      loginCount,
      otherCount,
    };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return logs.filter((log) => {
      const category = classifyLogAction(log.action, log.entityType);
      if (filterAction !== 'ALL' && category !== filterAction) return false;
      if (!q) return true;

      const actor = (log.user?.fullName || log.user?.username || '').toLowerCase();
      const desc = (log.description || log.action || '').toLowerCase();
      const ref = (log.referenceCode || '').toLowerCase();
      const prod = (log.productName || '').toLowerCase();
      const sku = (log.sku || '').toLowerCase();
      const ip = (log.ipAddress || '').toLowerCase();
      const matchSerial =
        Array.isArray(log.serials) && log.serials.some((s) => s.toLowerCase().includes(q));

      return (
        actor.includes(q) ||
        desc.includes(q) ||
        ref.includes(q) ||
        prod.includes(q) ||
        sku.includes(q) ||
        ip.includes(q) ||
        matchSerial
      );
    });
  }, [logs, filterAction, searchTerm]);

  const displayedLogs = useMemo(() => {
    return filteredLogs.slice(0, visibleCount);
  }, [filteredLogs, visibleCount]);

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={onBack} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Nhật Ký Thao Tác</Text>
          <Text style={styles.headerSubtitle}>Giám sát hành vi &amp; biến động kho</Text>
        </View>
        <TouchableOpacity
          style={styles.refreshHeaderBtn}
          onPress={() => {
            setLoading(true);
            void loadLogs();
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh" size={20} color="#38bdf8" />
        </TouchableOpacity>
      </View>

      {!isManager ? (
        <View style={styles.forbiddenContainer}>
          <View style={styles.forbiddenIcon}>
            <MaterialCommunityIcons name="shield-lock-outline" size={44} color="#e11d48" />
          </View>
          <Text style={styles.forbiddenTitle}>Không có quyền truy cập</Text>
          <Text style={styles.forbiddenDesc}>
            Chức năng xem nhật ký thao tác hệ thống chỉ dành cho vai trò Quản lý kho.
          </Text>
          <TouchableOpacity style={styles.forbiddenBtn} onPress={onBack}>
            <Text style={styles.forbiddenBtnText}>Quay lại trang chủ</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* Search & Filters */}
          <View style={styles.searchSection}>
            <View style={styles.inputWrap}>
              <Ionicons name="search" size={18} color="#94a3b8" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                value={searchTerm}
                onChangeText={(text) => {
                  setSearchTerm(text);
                  setVisibleCount(25);
                }}
                placeholder="Tìm mã phiếu, sản phẩm, serial, IP, người thao tác..."
                placeholderTextColor="#94a3b8"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {!!searchTerm && (
                <TouchableOpacity onPress={() => setSearchTerm('')} style={styles.clearBtn}>
                  <Ionicons name="close-circle" size={18} color="#94a3b8" />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterStrip}
            >
              {(
                [
                  { key: 'ALL', label: `Tất cả (${stats.total})`, activeBg: '#1e293b' },
                  { key: 'NHAP_KHO', label: `Nhập kho (${stats.receiptCount})`, activeBg: '#059669' },
                  { key: 'XUAT_KHO', label: `Xuất kho (${stats.issueCount})`, activeBg: '#4f46e5' },
                  { key: 'DANG_NHAP', label: `Đăng nhập (${stats.loginCount})`, activeBg: '#0284c7' },
                  ...(stats.otherCount > 0
                    ? [
                        {
                          key: 'DIEU_CHINH' as FilterAction,
                          label: `Khác (${stats.otherCount})`,
                          activeBg: '#d97706',
                        },
                      ]
                    : []),
                ] as Array<{ key: FilterAction; label: string; activeBg: string }>
              ).map((tab) => {
                const active = filterAction === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[
                      styles.filterChip,
                      active && { backgroundColor: tab.activeBg, borderColor: tab.activeBg },
                    ]}
                    onPress={() => {
                      setFilterAction(tab.key);
                      setVisibleCount(25);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.resultMetaRow}>
              <Text style={styles.resultMetaText}>
                Hiển thị <Text style={styles.resultMetaBold}>{displayedLogs.length}</Text> /{' '}
                <Text style={styles.resultMetaBold}>{filteredLogs.length}</Text> sự kiện
              </Text>
              <View style={styles.auditShieldPill}>
                <MaterialCommunityIcons name="shield-check" size={13} color="#059669" />
                <Text style={styles.auditShieldText}>Audit Trail</Text>
              </View>
            </View>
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
                onRefresh={onRefresh}
                colors={['#4f46e5']}
                tintColor="#4f46e5"
              />
            }
          >
            {loading ? (
              <View style={styles.stateBox}>
                <ActivityIndicator size="large" color="#4f46e5" />
                <Text style={styles.stateTitle}>Đang tải nhật ký thao tác...</Text>
                <Text style={styles.stateDesc}>Đang đồng bộ lịch sử biến động kho và đăng nhập</Text>
              </View>
            ) : error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={22} color="#e11d48" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.errorTitle}>Không thể tải nhật ký</Text>
                  <Text style={styles.errorMsg}>{error}</Text>
                  <TouchableOpacity
                    style={styles.retryBtn}
                    onPress={() => {
                      setLoading(true);
                      void loadLogs();
                    }}
                  >
                    <Text style={styles.retryBtnText}>Thử lại</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : displayedLogs.length === 0 ? (
              <View style={styles.emptyBox}>
                <MaterialCommunityIcons name="history" size={42} color="#94a3b8" />
                <Text style={styles.emptyTitle}>Không có nhật ký phù hợp</Text>
                <Text style={styles.emptyDesc}>
                  Hãy thử thay đổi từ khóa tìm kiếm hoặc chọn bộ lọc khác.
                </Text>
              </View>
            ) : (
              <View style={styles.logList}>
                {displayedLogs.map((log, idx) => {
                  const key = getLogKey(log, idx);
                  const category = classifyLogAction(log.action, log.entityType);
                  const meta = getCategoryMeta(category);
                  const isExpanded = !!expandedKeys[key];
                  const serials = Array.isArray(log.serials) ? log.serials : [];
                  const actorName = log.user?.fullName || log.user?.username || 'Hệ thống';

                  return (
                    <View key={key} style={[styles.logCard, { borderLeftColor: meta.accent }]}>
                      {/* Row 1: Action Badge + Reference Code + Time */}
                      <View style={styles.cardTopRow}>
                        <View style={styles.cardBadges}>
                          <View
                            style={[
                              styles.actionBadge,
                              {
                                backgroundColor: meta.badgeBg,
                                borderColor: meta.badgeBorder,
                              },
                            ]}
                          >
                            <MaterialCommunityIcons
                              name={meta.icon}
                              size={12}
                              color={meta.badgeText}
                            />
                            <Text style={[styles.actionBadgeText, { color: meta.badgeText }]}>
                              {meta.label}
                            </Text>
                          </View>

                          {!!log.referenceCode && (
                            <View style={styles.refBadge}>
                              <MaterialCommunityIcons
                                name="tag-outline"
                                size={11}
                                color="#475569"
                              />
                              <Text style={styles.refBadgeText}>{log.referenceCode}</Text>
                            </View>
                          )}
                        </View>

                        <Text style={styles.timeText}>{formatLogTime(log.createdAt)}</Text>
                      </View>

                      {/* Row 2: Actor & IP */}
                      <View style={styles.actorRow}>
                        <View style={styles.actorWrap}>
                          <Ionicons name="person-circle-outline" size={15} color="#64748b" />
                          <Text style={styles.actorText} numberOfLines={1}>
                            {actorName}
                          </Text>
                        </View>
                        {!!log.ipAddress && (
                          <View style={styles.ipBadge}>
                            <Ionicons name="globe-outline" size={11} color="#64748b" />
                            <Text style={styles.ipText}>{log.ipAddress}</Text>
                          </View>
                        )}
                      </View>

                      {/* Row 3: Description + Quantity Change */}
                      <View style={styles.descRow}>
                        <Text style={styles.descText}>
                          {log.description || log.action || 'Thao tác hệ thống'}
                        </Text>
                        {typeof log.quantityChange === 'number' && (
                          <View
                            style={[
                              styles.qtyBadge,
                              log.quantityChange > 0
                                ? styles.qtyPositive
                                : log.quantityChange < 0
                                  ? styles.qtyNegative
                                  : styles.qtyNeutral,
                            ]}
                          >
                            <Text
                              style={[
                                styles.qtyText,
                                log.quantityChange > 0
                                  ? { color: '#047857' }
                                  : log.quantityChange < 0
                                    ? { color: '#be123c' }
                                    : { color: '#334155' },
                              ]}
                            >
                              {log.quantityChange > 0
                                ? `+${log.quantityChange}`
                                : String(log.quantityChange)}
                            </Text>
                          </View>
                        )}
                      </View>

                      {/* Row 4: Expandable Serial/IMEI list */}
                      {serials.length > 0 && (
                        <View style={styles.serialSection}>
                          <TouchableOpacity
                            style={styles.serialToggleBtn}
                            onPress={() => toggleExpand(key)}
                            activeOpacity={0.75}
                          >
                            <MaterialCommunityIcons name="layers-outline" size={14} color="#4f46e5" />
                            <Text style={styles.serialToggleText}>
                              {isExpanded
                                ? `Thu gọn (${serials.length} Serial/IMEI)`
                                : `Xem chi tiết ${serials.length} số Serial/IMEI`}
                            </Text>
                            <Ionicons
                              name={isExpanded ? 'chevron-up' : 'chevron-down'}
                              size={14}
                              color="#4f46e5"
                            />
                          </TouchableOpacity>

                          {isExpanded && (
                            <View style={styles.serialListWrap}>
                              {serials.map((sn, sIdx) => (
                                <TouchableOpacity
                                  key={`${key}-sn-${sIdx}`}
                                  style={styles.serialPill}
                                  disabled={!onOpenSerialTrace}
                                  onPress={() => onOpenSerialTrace?.(sn)}
                                  activeOpacity={0.75}
                                >
                                  <Text style={styles.serialPillText}>#{sn}</Text>
                                  {!!onOpenSerialTrace && (
                                    <Ionicons name="search" size={11} color="#2563eb" />
                                  )}
                                </TouchableOpacity>
                              ))}
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })}

                {filteredLogs.length > displayedLogs.length && (
                  <TouchableOpacity
                    style={styles.loadMoreBtn}
                    onPress={() => setVisibleCount((prev) => prev + 25)}
                    activeOpacity={0.8}
                  >
                    <MaterialCommunityIcons name="history" size={16} color="#334155" />
                    <Text style={styles.loadMoreText}>
                      Tải thêm ({filteredLogs.length - displayedLogs.length} sự kiện còn lại)
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            <View style={{ height: 28 }} />
          </ScrollView>
        </>
      )}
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
  iconBtn: {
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
  refreshHeaderBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  forbiddenContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
  },
  forbiddenIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#fff1f2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  forbiddenTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 6,
  },
  forbiddenDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  forbiddenBtn: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  forbiddenBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  searchSection: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    gap: 10,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 42,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    color: '#0f172a',
    fontWeight: '500',
  },
  clearBtn: {
    padding: 4,
  },
  filterStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterChip: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  resultMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  resultMetaText: {
    fontSize: 11.5,
    color: '#64748b',
  },
  resultMetaBold: {
    fontWeight: '800',
    color: '#0f172a',
  },
  auditShieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  auditShieldText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  body: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  bodyContent: {
    padding: 16,
  },
  stateBox: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  stateTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  stateDesc: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: '#fff1f2',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#fecdd3',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  errorTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#be123c',
  },
  errorMsg: {
    fontSize: 12,
    color: '#9f1239',
    marginTop: 2,
    lineHeight: 17,
  },
  retryBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#4f46e5',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginTop: 4,
  },
  emptyDesc: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  logList: {
    gap: 10,
  },
  logCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderLeftWidth: 4,
    gap: 7,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  cardBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  actionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  actionBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  refBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  refBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#334155',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  timeText: {
    fontSize: 10.5,
    color: '#64748b',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  actorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  actorWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  actorText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  ipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ipText: {
    fontSize: 10.5,
    color: '#475569',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  descRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  descText: {
    flex: 1,
    fontSize: 12.5,
    color: '#334155',
    lineHeight: 18,
    fontWeight: '500',
  },
  qtyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  qtyPositive: {
    backgroundColor: '#dcfce7',
  },
  qtyNegative: {
    backgroundColor: '#ffe4e6',
  },
  qtyNeutral: {
    backgroundColor: '#f1f5f9',
  },
  qtyText: {
    fontSize: 11.5,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  serialSection: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
    marginTop: 2,
  },
  serialToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  serialToggleText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4f46e5',
  },
  serialListWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  serialPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  serialPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1e293b',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  loadMoreBtn: {
    marginTop: 6,
    backgroundColor: '#e2e8f0',
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  loadMoreText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
  },
});
