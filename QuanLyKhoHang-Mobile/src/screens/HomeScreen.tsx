import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Platform,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { receiptApi } from '../api/receiptApi';
import { WarehouseEventPayload } from '../api/warehouseSocket';
import { DashboardStats, User } from '../types';

interface Props {
  onOpenUniversalQRScanner: () => void;
  onOpenSerialTrace: (serial?: string) => void;
  onOpenAuditLogs?: () => void;
  currentUser?: User | null;
  wsStatus?: string;
  lastEvent?: WarehouseEventPayload | null;
  onLogout?: () => void;
}

export default function HomeScreen({
  onOpenUniversalQRScanner,
  onOpenSerialTrace,
  onOpenAuditLogs,
  currentUser,
  lastEvent,
  onLogout,
}: Props) {
  const isManager = currentUser?.role === 'QUAN_LY_KHO';
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [liveNotice, setLiveNotice] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      const data = await receiptApi.getDashboardStats();
      if (data) {
        setStats(data);
      }
    } catch (e) {
      console.warn('Lỗi khi tải thống kê:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (!lastEvent) return;
    void fetchStats();
    if (lastEvent.message && lastEvent.eventType !== 'AUDIT_LOG_UPDATED') {
      setLiveNotice(lastEvent.message);
      const timer = setTimeout(() => setLiveNotice(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [lastEvent, fetchStats]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchStats();
    setIsRefreshing(false);
  }, [fetchStats]);

  const totalStock = stats?.totalStock ?? 0;
  const totalProducts = stats?.totalProducts ?? 0;
  const pendingCount = stats?.pendingApprovalCount ?? 0;
  const lowStockCount = stats?.lowStockCount ?? 0;
  const outOfStockCount = stats?.outOfStockCount ?? 0;
  const totalInventoryValue = stats?.totalInventoryValue ?? 0;

  const formattedInventoryValue = useMemo(() => {
    if (totalInventoryValue >= 1_000_000_000) {
      return `${(totalInventoryValue / 1_000_000_000).toFixed(2)} tỷ ₫`;
    }
    if (totalInventoryValue >= 1_000_000) {
      return `${(totalInventoryValue / 1_000_000).toFixed(1)} tr ₫`;
    }
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalInventoryValue);
  }, [totalInventoryValue]);

  return (
    <SafeAreaView style={styles.safeArea}>

      {/* ================= TOP NAV BAR (DARK SLATE LIKE WEB HEADER) ================= */}
      <View style={styles.topNav}>
        <View style={styles.brandContainer}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.brandLogoImage}
            resizeMode="contain"
          />
          <View>
            <View style={styles.brandTitleRow}>
              <Text style={styles.brandTitle}>TechWMS</Text>
              <View style={styles.mobileBadge}>
                <Text style={styles.mobileBadgeText}>PRO</Text>
              </View>
            </View>
            <Text style={styles.brandSubtitle}>Quản lý kho thông minh</Text>
          </View>
        </View>

        <View style={styles.topNavRight}>
          {!!onLogout && (
            <TouchableOpacity
              style={[styles.settingsBtn, { borderColor: 'rgba(239, 68, 68, 0.4)', backgroundColor: 'rgba(239, 68, 68, 0.12)' }]}
              onPress={onLogout}
              activeOpacity={0.7}
            >
              <Ionicons name="log-out-outline" size={20} color="#f87171" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ================= USER STATUS STRIP ================= */}
      <View style={styles.statusStrip}>
        <View style={styles.userRolePill}>
          <MaterialCommunityIcons name="account-circle" size={16} color="#38bdf8" />
          <Text style={styles.userRoleText} numberOfLines={1}>
            {currentUser?.role === 'QUAN_LY_KHO' ? 'Quản lý: ' : 'Thủ kho: '}
            <Text style={styles.userRoleBold}>
              {currentUser?.fullName || currentUser?.username || 'thanhtien173'}
            </Text>
          </Text>
        </View>
      </View>

      {liveNotice && (
        <View style={styles.liveNoticeBanner}>
          <Ionicons name="sync-circle" size={16} color="#0284c7" />
          <Text style={styles.liveNoticeText} numberOfLines={2}>
            {liveNotice}
          </Text>
        </View>
      )}

      {/* ================= MAIN SCROLLABLE CONTENT (LIGHT CANVAS #F8FAFC) ================= */}
      <ScrollView
        style={styles.canvas}
        contentContainerStyle={styles.canvasContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={['#2563eb']}
            tintColor="#2563eb"
          />
        }
      >
        {/* ================= 4 METRIC STATS CARDS (SYNCHRONIZED WITH WEB DASHBOARD) ================= */}
        <View style={styles.statsGrid}>
          {/* Card 1: Tổng Tồn Thiết Bị */}
          <View style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: '#eff6ff' }]}>
              <MaterialCommunityIcons name="cube-outline" size={22} color="#2563eb" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber} numberOfLines={1} adjustsFontSizeToFit>
                {totalStock.toLocaleString('vi-VN')}
              </Text>
              <Text style={styles.statLabel}>Tổng Tồn Thiết Bị</Text>
              <Text style={[styles.statSub, { color: '#059669' }]} numberOfLines={1}>
                {totalProducts} danh mục SKU
              </Text>
            </View>
          </View>

          {/* Card 2: Chờ Phê Duyệt */}
          <View style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: pendingCount > 0 ? '#fffbeb' : '#ecfdf5' }]}>
              <MaterialCommunityIcons
                name="clipboard-check-outline"
                size={22}
                color={pendingCount > 0 ? '#d97706' : '#059669'}
              />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber} numberOfLines={1}>
                {pendingCount}
              </Text>
              <Text style={styles.statLabel}>Chờ Phê Duyệt</Text>
              <Text
                style={[styles.statSub, { color: pendingCount > 0 ? '#d97706' : '#059669' }]}
                numberOfLines={1}
              >
                {pendingCount > 0 ? 'Cần QL duyệt' : 'Đã duyệt hết'}
              </Text>
            </View>
          </View>

          {/* Card 3: Cảnh Báo Tồn Kho */}
          <View style={styles.statCard}>
            <View
              style={[
                styles.statIconBox,
                { backgroundColor: outOfStockCount > 0 || lowStockCount > 0 ? '#fff1f2' : '#f0fdf4' },
              ]}
            >
              <MaterialCommunityIcons
                name="alert-outline"
                size={22}
                color={outOfStockCount > 0 || lowStockCount > 0 ? '#e11d48' : '#059669'}
              />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber} numberOfLines={1}>
                {outOfStockCount}
              </Text>
              <Text style={styles.statLabel}>Cảnh Báo Tồn Kho</Text>
              <Text
                style={[
                  styles.statSub,
                  { color: lowStockCount > 0 ? '#e11d48' : '#059669' },
                ]}
                numberOfLines={1}
              >
                {lowStockCount > 0 ? `${lowStockCount} SP dưới mức` : 'Tồn an toàn'}
              </Text>
            </View>
          </View>

          {/* Card 4: Giá Trị Tồn Kho */}
          <View style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: '#f5f3ff' }]}>
              <MaterialCommunityIcons name="currency-usd" size={22} color="#7c3aed" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber} numberOfLines={1} adjustsFontSizeToFit>
                {formattedInventoryValue}
              </Text>
              <Text style={styles.statLabel}>Giá Trị Tồn Kho</Text>
              <Text style={[styles.statSub, { color: '#7c3aed' }]} numberOfLines={1}>
                Định giá vốn kho
              </Text>
            </View>
          </View>
        </View>

        {/* ================= HERO ACTION CARD: 1 NÚT MỞ CAMERA QUÉT QR TẤT CẢ TRONG 1 ================= */}
        <View style={styles.heroSection}>
          <View style={styles.heroCard}>
            {/* Header pill inside card */}
            <View style={styles.heroHeader}>
              <View style={styles.heroBadge}>
                <MaterialCommunityIcons name="qrcode-scan" size={14} color="#34d399" />
                <Text style={styles.heroBadgeText}>QUÉT QR TẤT CẢ TRONG 1</Text>
              </View>
              <View style={styles.readyIndicator}>
                <View style={styles.readyDot} />
                <Text style={styles.readyText}>Camera Sẵn Sàng</Text>
              </View>
            </View>

            <Text style={styles.heroTitle}>Quét Mã QR &amp; Barcode Kho</Text>
            <Text style={styles.heroDesc}>
              Tự động nhận diện Phiếu Nhập, Phiếu Xuất, Tem Sản Phẩm và Serial/IMEI chỉ với một lần quét camera.
            </Text>

            <View style={styles.qrCapabilityRow}>
              <View style={styles.qrCapChip}>
                <Text style={styles.qrCapText}>Phiếu nhập (PNK)</Text>
              </View>
              <View style={styles.qrCapChip}>
                <Text style={styles.qrCapText}>Phiếu xuất (PXK)</Text>
              </View>
              <View style={styles.qrCapChip}>
                <Text style={styles.qrCapText}>Sản phẩm / SKU</Text>
              </View>
              <View style={styles.qrCapChip}>
                <Text style={styles.qrCapText}>Serial / IMEI</Text>
              </View>
            </View>

            {/* Single Camera Action Button */}
            <TouchableOpacity
              style={styles.heroButton}
              onPress={onOpenUniversalQRScanner}
              activeOpacity={0.88}
            >
              <MaterialCommunityIcons name="camera-iris" size={22} color="#ffffff" />
              <Text style={styles.heroButtonText}>MỞ CAMERA QUÉT MÃ QR</Text>
              <Ionicons name="arrow-forward" size={18} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* ================= TIỆN ÍCH TRA CỨU & GIÁM SÁT ================= */}
        <View style={styles.modulesSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>TIỆN ÍCH QUẢN LÝ &amp; TRA CỨU</Text>
            <Text style={styles.sectionCount}>
              {isManager ? '2 Chức năng' : '1 Chức năng'}
            </Text>
          </View>

          {/* Truy Vết IMEI / Serial */}
          <TouchableOpacity
            style={styles.moduleCard}
            onPress={() => onOpenSerialTrace()}
            activeOpacity={0.8}
          >
            <View style={styles.moduleCardTop}>
              <View style={[styles.moduleIconBox, { backgroundColor: '#eff6ff' }]}>
                <MaterialCommunityIcons name="shield-search" size={24} color="#2563eb" />
              </View>
              <View style={styles.moduleMeta}>
                <View style={styles.badgeRow}>
                  <View style={[styles.tagBadge, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }]}>
                    <Text style={[styles.tagBadgeText, { color: '#1d4ed8' }]}>TRUY VẾT IMEI / SERIAL</Text>
                  </View>
                  <Text style={styles.moduleCodeHint}>Mã: IMEI / SN</Text>
                </View>
                <Text style={styles.moduleTitle}>Truy Vết Nguồn Gốc Thiết Bị</Text>
              </View>
            </View>
            <Text style={styles.moduleDesc}>
              Tìm theo tên máy, SKU hoặc chọn trực tiếp trong danh sách IMEI để xem Nhà cung cấp, phiếu nhập, phiếu xuất và lịch sử thẻ kho.
            </Text>
            <View style={styles.moduleCardBottom}>
              <Text style={[styles.moduleLinkText, { color: '#2563eb' }]}>
                Mở danh sách &amp; truy vết IMEI / Serial
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#2563eb" />
            </View>
          </TouchableOpacity>

          {/* Nhật Ký Thao Tác (Chỉ dành cho Quản lý kho) */}
          {isManager && onOpenAuditLogs && (
            <TouchableOpacity
              style={styles.moduleCard}
              onPress={onOpenAuditLogs}
              activeOpacity={0.8}
            >
              <View style={styles.moduleCardTop}>
                <View style={[styles.moduleIconBox, { backgroundColor: '#eef2ff' }]}>
                  <MaterialCommunityIcons name="history" size={24} color="#4f46e5" />
                </View>
                <View style={styles.moduleMeta}>
                  <View style={styles.badgeRow}>
                    <View style={[styles.tagBadge, { backgroundColor: '#eef2ff', borderColor: '#c7d2fe' }]}>
                      <Text style={[styles.tagBadgeText, { color: '#4338ca' }]}>QUẢN LÝ KHO</Text>
                    </View>
                    <Text style={styles.moduleCodeHint}>Audit Log</Text>
                  </View>
                  <Text style={styles.moduleTitle}>Nhật Ký Thao Tác Hệ Thống</Text>
                </View>
              </View>
              <Text style={styles.moduleDesc}>
                Giám sát toàn bộ lịch sử nhập kho, xuất kho, điều chỉnh tồn, danh sách Serial/IMEI theo phiếu và lượt đăng nhập của nhân sự.
              </Text>
              <View style={styles.moduleCardBottom}>
                <Text style={[styles.moduleLinkText, { color: '#4f46e5' }]}>
                  Xem nhật ký thao tác (Audit Log)
                </Text>
                <Ionicons name="chevron-forward" size={16} color="#4f46e5" />
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* ================= QUICK USAGE GUIDE (MATCHING WEB ALERT BOX) ================= */}
        <View style={styles.guideBanner}>
          <View style={styles.guideIconCol}>
            <Ionicons name="information-circle" size={22} color="#0284c7" />
          </View>
          <View style={styles.guideTextCol}>
            <Text style={styles.guideTitle}>Hướng Dẫn Thao Tác Nhanh</Text>
            <Text style={styles.guideBody}>
              1. Trên trình duyệt Web máy tính, mở mục <Text style={styles.boldText}>Phiếu Nhập</Text>, <Text style={styles.boldText}>Phiếu Xuất</Text> hoặc <Text style={styles.boldText}>Sản Phẩm</Text>.{'\n'}
              2. Bấm nút <Text style={styles.boldText}>"Mã QR"</Text> để phóng to mã.{'\n'}
              3. Mở app này hướng camera vào màn hình máy tính để xem chi tiết tức thì.
            </Text>
          </View>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0f172a', // Slate 900 for top bar
  },
  // Top Navigation Bar
  topNav: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 36 : 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandLogoImage: {
    width: 48,
    height: 48,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  mobileBadge: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  mobileBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  brandSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  topNavRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingsBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#1e293b',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  // Status Strip
  statusStrip: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  userRolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  userRoleText: {
    fontSize: 11,
    color: '#cbd5e1',
  },
  userRoleBold: {
    fontWeight: '700',
    color: '#38bdf8',
  },
  liveNoticeBanner: {
    backgroundColor: '#e0f2fe',
    borderBottomWidth: 1,
    borderBottomColor: '#bae6fd',
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveNoticeText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#0369a1',
  },
  // Canvas (Body)
  canvas: {
    flex: 1,
    backgroundColor: '#f8fafc', // Slate 50 matching Web
  },
  canvasContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  // Stats Grid (4 Cards like Web Dashboard)
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statContent: {
    flex: 1,
  },
  statNumber: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 20,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    marginTop: 1,
  },
  statSub: {
    fontSize: 9,
    fontWeight: '600',
    marginTop: 1,
  },
  // Hero Section
  heroSection: {
    marginBottom: 18,
  },
  heroCard: {
    backgroundColor: '#0f172a', // Deep slate like web cards
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 5,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#064e3b',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#059669',
  },
  heroBadgeText: {
    color: '#34d399',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  readyIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  readyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34d399',
  },
  readyText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '500',
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 6,
  },
  heroDesc: {
    fontSize: 12,
    color: '#94a3b8',
    lineHeight: 18,
    marginBottom: 12,
  },
  qrCapabilityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  qrCapChip: {
    backgroundColor: 'rgba(148, 163, 184, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.28)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  qrCapText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#cbd5e1',
  },
  heroButton: {
    backgroundColor: '#10b981', // Emerald button
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  heroButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  // Modules Section
  modulesSection: {
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.8,
  },
  sectionCount: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
  moduleCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  moduleCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 8,
  },
  moduleIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moduleMeta: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  tagBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  tagBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  moduleCodeHint: {
    fontSize: 10,
    color: '#94a3b8',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  moduleDesc: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 18,
    marginBottom: 12,
  },
  moduleCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
  },
  moduleLinkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  // Guide Banner (Like Web Alert)
  guideBanner: {
    backgroundColor: '#eff6ff', // Light blue tint
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  guideIconCol: {
    marginTop: 2,
  },
  guideTextCol: {
    flex: 1,
  },
  guideTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e40af',
    marginBottom: 4,
  },
  guideBody: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
  },
  boldText: {
    fontWeight: '700',
    color: '#0f172a',
  },
});
