import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  SafeAreaView,
  StatusBar,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { getApiBaseUrl, setCustomApiUrl } from '../api/config';

interface Props {
  onOpenUniversalQRScanner: () => void;
  onOpenCopilot?: () => void;
}

export default function HomeScreen({ onOpenUniversalQRScanner, onOpenCopilot }: Props) {
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(getApiBaseUrl());

  const handleSaveServerUrl = () => {
    setCustomApiUrl(serverUrlInput);
    setIsConfigOpen(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* ================= TOP NAV BAR (DARK SLATE LIKE WEB HEADER) ================= */}
      <View style={styles.topNav}>
        <View style={styles.brandContainer}>
          <View style={styles.brandIconBox}>
            <MaterialCommunityIcons name="warehouse" size={24} color="#34d399" />
          </View>
          <View>
            <View style={styles.brandTitleRow}>
              <Text style={styles.brandTitle}>Smart Warehouse</Text>
              <View style={styles.mobileBadge}>
                <Text style={styles.mobileBadgeText}>MOBILE</Text>
              </View>
            </View>
            <Text style={styles.brandSubtitle}>Hệ Thống Quản Lý Kho Thông Minh</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.settingsBtn}
          onPress={() => setIsConfigOpen(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="settings-outline" size={20} color="#94a3b8" />
        </TouchableOpacity>
      </View>

      {/* ================= USER & SYSTEM STATUS STRIP (LIKE WEB TOPBAR) ================= */}
      <View style={styles.statusStrip}>
        <View style={styles.userRolePill}>
          <MaterialCommunityIcons name="account-circle" size={16} color="#38bdf8" />
          <Text style={styles.userRoleText}>
            Thủ kho: <Text style={styles.userRoleBold}>thanhtien173</Text> (Kho Trung Tâm)
          </Text>
        </View>

        <TouchableOpacity
          style={styles.apiStatusBadge}
          onPress={() => setIsConfigOpen(true)}
          activeOpacity={0.7}
        >
          <View style={styles.pulseDot} />
          <Text style={styles.apiStatusText} numberOfLines={1}>
            API: {getApiBaseUrl().replace('http://', '')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ================= MAIN SCROLLABLE CONTENT (LIGHT CANVAS #F8FAFC) ================= */}
      <ScrollView
        style={styles.canvas}
        contentContainerStyle={styles.canvasContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ================= 4 METRIC STATS CARDS (EXACT MATCH WITH WEB DASHBOARD) ================= */}
        <View style={styles.statsGrid}>
          {/* Stat 1: Phiếu Nhập */}
          <View style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: '#ecfdf5' }]}>
              <MaterialCommunityIcons name="tray-arrow-down" size={22} color="#059669" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber}>24</Text>
              <Text style={styles.statLabel}>Phiếu Nhập</Text>
              <Text style={[styles.statSub, { color: '#059669' }]}>Đã duyệt lưu kho</Text>
            </View>
          </View>

          {/* Stat 2: Phiếu Xuất */}
          <View style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: '#f0f9ff' }]}>
              <MaterialCommunityIcons name="tray-arrow-up" size={22} color="#0284c7" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber}>18</Text>
              <Text style={styles.statLabel}>Phiếu Xuất</Text>
              <Text style={[styles.statSub, { color: '#0284c7' }]}>Đã giao đại lý</Text>
            </View>
          </View>

          {/* Stat 3: Tồn Kho Sản Phẩm */}
          <View style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: '#faf5ff' }]}>
              <MaterialCommunityIcons name="cube-outline" size={22} color="#7c3aed" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber}>1,420</Text>
              <Text style={styles.statLabel}>Sản Phẩm</Text>
              <Text style={[styles.statSub, { color: '#7c3aed' }]}>Theo dõi tồn kho</Text>
            </View>
          </View>

          {/* Stat 4: Quản lý IMEI */}
          <View style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: '#fffbeb' }]}>
              <MaterialCommunityIcons name="barcode-scan" size={22} color="#d97706" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber}>100%</Text>
              <Text style={styles.statLabel}>Serial / IMEI</Text>
              <Text style={[styles.statSub, { color: '#d97706' }]}>Vòng đời thiết bị</Text>
            </View>
          </View>
        </View>

        {/* ================= HERO ACTION CARD: MÁY QUÉT QR 3-TRONG-1 ================= */}
        <View style={styles.heroSection}>
          <TouchableOpacity
            style={styles.heroCard}
            onPress={onOpenUniversalQRScanner}
            activeOpacity={0.88}
          >
            {/* Header pill inside card */}
            <View style={styles.heroHeader}>
              <View style={styles.heroBadge}>
                <MaterialCommunityIcons name="qrcode-scan" size={14} color="#34d399" />
                <Text style={styles.heroBadgeText}>TÁC VỤ QUÉT THÔNG MINH</Text>
              </View>
              <View style={styles.readyIndicator}>
                <View style={styles.readyDot} />
                <Text style={styles.readyText}>Camera Sẵn Sàng</Text>
              </View>
            </View>

            <Text style={styles.heroTitle}>Quét Mã QR & Barcode Kho</Text>
            <Text style={styles.heroDesc}>
              Nhận diện tức thì Phiếu Nhập Kho, Phiếu Xuất Kho hoặc Tem Sản Phẩm. Hiển thị thông tin
              chi tiết, số lượng tồn kho và danh sách toàn bộ Serial/IMEI khép kín.
            </Text>

            {/* Big Action Button */}
            <View style={styles.heroButton}>
              <MaterialCommunityIcons name="camera-iris" size={22} color="#ffffff" />
              <Text style={styles.heroButtonText}>MỞ MÁY ẢNH QUÉT NGAY</Text>
              <Ionicons name="arrow-forward" size={18} color="#ffffff" />
            </View>
          </TouchableOpacity>
        </View>

        {/* ================= HERO ACTION CARD 2: WAREHOUSE COPILOT (GIỌNG NÓI RẢNH TAY) ================= */}
        <View style={[styles.heroSection, { paddingTop: 0 }]}>
          <TouchableOpacity
            style={[styles.heroCard, { backgroundColor: '#1e1b4b', borderColor: '#4f46e5' }]}
            onPress={onOpenCopilot}
            activeOpacity={0.88}
          >
            <View style={styles.heroHeader}>
              <View style={[styles.heroBadge, { backgroundColor: 'rgba(99, 102, 241, 0.2)', borderColor: 'rgba(99, 102, 241, 0.4)' }]}>
                <MaterialCommunityIcons name="microphone" size={14} color="#818cf8" />
                <Text style={[styles.heroBadgeText, { color: '#a5b4fc' }]}>TRỢ LÝ ĐIỀU HÀNH KHO AI</Text>
              </View>
              <View style={[styles.readyIndicator, { backgroundColor: 'rgba(56, 189, 248, 0.15)', borderColor: 'rgba(56, 189, 248, 0.3)' }]}>
                <View style={[styles.readyDot, { backgroundColor: '#38bdf8' }]} />
                <Text style={[styles.readyText, { color: '#38bdf8' }]}>Giọng Nói Rảnh Tay</Text>
              </View>
            </View>

            <Text style={styles.heroTitle}>Warehouse Copilot</Text>
            <Text style={styles.heroDesc}>
              Trợ lý AI Agent hỗ trợ Thủ kho bốc dỡ hàng: Chạm micro hỏi tồn kho, truy vết IMEI, cảnh báo sắp hết hàng và tự động tạo dự thảo phiếu xuất.
            </Text>

            <View style={[styles.heroButton, { backgroundColor: '#4338ca' }]}>
              <MaterialCommunityIcons name="waveform" size={22} color="#ffffff" />
              <Text style={styles.heroButtonText}>BẬT TRỢ LÝ GIỌNG NÓI</Text>
              <Ionicons name="arrow-forward" size={18} color="#ffffff" />
            </View>
          </TouchableOpacity>
        </View>

        {/* ================= 3 MODULE CARDS (SYNCHRONIZED WITH WEB BUSINESS MODULES) ================= */}
        <View style={styles.modulesSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>NGHIỆP VỤ TRA CỨU HỖ TRỢ</Text>
            <Text style={styles.sectionCount}>3 Nhóm đối tượng</Text>
          </View>

          {/* Module 1: Phiếu Nhập Kho */}
          <TouchableOpacity
            style={styles.moduleCard}
            onPress={onOpenUniversalQRScanner}
            activeOpacity={0.8}
          >
            <View style={styles.moduleCardTop}>
              <View style={[styles.moduleIconBox, { backgroundColor: '#ecfdf5' }]}>
                <MaterialCommunityIcons name="tray-arrow-down" size={24} color="#059669" />
              </View>
              <View style={styles.moduleMeta}>
                <View style={styles.badgeRow}>
                  <View style={[styles.tagBadge, { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' }]}>
                    <Text style={[styles.tagBadgeText, { color: '#047857' }]}>PHIẾU NHẬP KHO</Text>
                  </View>
                  <Text style={styles.moduleCodeHint}>Mã: PNK-xxxx / RECEIPT:xxx</Text>
                </View>
                <Text style={styles.moduleTitle}>Tra Cứu Phiếu Nhập Hàng</Text>
              </View>
            </View>
            <Text style={styles.moduleDesc}>
              Xem nhà cung cấp, ngày nhập kho, người lập phiếu, thủ kho phê duyệt, tổng tiền chứng từ
              và bảng danh sách toàn bộ mã Serial/IMEI từng máy đã nhập.
            </Text>
            <View style={styles.moduleCardBottom}>
              <Text style={[styles.moduleLinkText, { color: '#059669' }]}>
                Quét mã QR trên phiếu nhập
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#059669" />
            </View>
          </TouchableOpacity>

          {/* Module 2: Phiếu Xuất Kho */}
          <TouchableOpacity
            style={styles.moduleCard}
            onPress={onOpenUniversalQRScanner}
            activeOpacity={0.8}
          >
            <View style={styles.moduleCardTop}>
              <View style={[styles.moduleIconBox, { backgroundColor: '#f0f9ff' }]}>
                <MaterialCommunityIcons name="tray-arrow-up" size={24} color="#0284c7" />
              </View>
              <View style={styles.moduleMeta}>
                <View style={styles.badgeRow}>
                  <View style={[styles.tagBadge, { backgroundColor: '#f0f9ff', borderColor: '#bae6fd' }]}>
                    <Text style={[styles.tagBadgeText, { color: '#0369a1' }]}>PHIẾU XUẤT KHO</Text>
                  </View>
                  <Text style={styles.moduleCodeHint}>Mã: PXK-xxxx / ISSUE:xxx</Text>
                </View>
                <Text style={styles.moduleTitle}>Tra Cứu Phiếu Xuất Hàng</Text>
              </View>
            </View>
            <Text style={styles.moduleDesc}>
              Xem thông tin đại lý/khách nhận, ngày xuất hàng, thủ kho duyệt, danh sách sản phẩm và
              toàn bộ mã Serial/IMEI đã bàn giao xuất kho.
            </Text>
            <View style={styles.moduleCardBottom}>
              <Text style={[styles.moduleLinkText, { color: '#0284c7' }]}>
                Quét mã QR trên phiếu xuất
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#0284c7" />
            </View>
          </TouchableOpacity>

          {/* Module 3: Sản Phẩm & Tồn Kho */}
          <TouchableOpacity
            style={styles.moduleCard}
            onPress={onOpenUniversalQRScanner}
            activeOpacity={0.8}
          >
            <View style={styles.moduleCardTop}>
              <View style={[styles.moduleIconBox, { backgroundColor: '#faf5ff' }]}>
                <MaterialCommunityIcons name="cube-outline" size={24} color="#7c3aed" />
              </View>
              <View style={styles.moduleMeta}>
                <View style={styles.badgeRow}>
                  <View style={[styles.tagBadge, { backgroundColor: '#faf5ff', borderColor: '#e9d5ff' }]}>
                    <Text style={[styles.tagBadgeText, { color: '#6d28d9' }]}>SẢN PHẨM & TỒN KHO</Text>
                  </View>
                  <Text style={styles.moduleCodeHint}>Mã: SKU / Barcode</Text>
                </View>
                <Text style={styles.moduleTitle}>Tra Cứu Tồn Kho & IMEI</Text>
              </View>
            </View>
            <Text style={styles.moduleDesc}>
              Xem mã SKU, tên thiết bị, danh mục, giá nhập chuẩn, số lượng máy thực tế còn trong kho
              và danh sách các mã Serial sẵn sàng xuất bán.
            </Text>
            <View style={styles.moduleCardBottom}>
              <Text style={[styles.moduleLinkText, { color: '#7c3aed' }]}>
                Quét mã QR hoặc Barcode tem máy
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#7c3aed" />
            </View>
          </TouchableOpacity>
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

      {/* ================= MODAL CẤU HÌNH SERVER IP (MATCHING WEB MODAL) ================= */}
      <Modal visible={isConfigOpen} transparent={true} animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalIconBox}>
                  <Ionicons name="server" size={18} color="#2563eb" />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Cấu Hình Máy Chủ API</Text>
                  <Text style={styles.modalSubtitle}>Đồng bộ với Spring Boot Backend</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setIsConfigOpen(false)}
              >
                <Ionicons name="close" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>ĐỊA CHỈ API BACKEND</Text>
              <TextInput
                style={styles.textInput}
                value={serverUrlInput}
                onChangeText={setServerUrlInput}
                placeholder="http://192.168.1.97:8080/api"
                placeholderTextColor="#94a3b8"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={styles.inputHelper}>
                Mặc định máy tính kết nối Wi-Fi tại địa chỉ: http://192.168.1.97:8080/api
              </Text>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setIsConfigOpen(false)}
              >
                <Text style={styles.cancelBtnText}>Đóng</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveServerUrl}
              >
                <Text style={styles.saveBtnText}>Lưu Cấu Hình</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* FLOATING ACTION COPILOT BUTTON */}
      <TouchableOpacity
        style={styles.floatingCopilotBtn}
        onPress={onOpenCopilot}
        activeOpacity={0.85}
      >
        <MaterialCommunityIcons name="microphone" size={24} color="#ffffff" />
        <View style={styles.floatingCopilotBadge}>
          <Text style={styles.floatingCopilotBadgeText}>AI</Text>
        </View>
      </TouchableOpacity>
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
  brandIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(52, 211, 153, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.3)',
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
  apiStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  apiStatusText: {
    fontSize: 10,
    color: '#94a3b8',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '600',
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
    width: '48.5%',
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
    marginBottom: 16,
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
  // Config Modal (Clean White Card like Web Modal)
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#dbeafe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalSubtitle: {
    fontSize: 11,
    color: '#64748b',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalBody: {
    padding: 18,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  textInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0f172a',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginBottom: 6,
  },
  inputHelper: {
    fontSize: 11,
    color: '#94a3b8',
    lineHeight: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#2563eb',
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  floatingCopilotBtn: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#4338ca',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#4338ca',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  floatingCopilotBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#38bdf8',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#0f172a',
  },
  floatingCopilotBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#0f172a',
  },
});
