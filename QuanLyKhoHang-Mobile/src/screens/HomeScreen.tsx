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
  onOpenQRScanner: () => void;
  onOpenSingleImeiScanner: () => void;
}

export default function HomeScreen({ onOpenQRScanner, onOpenSingleImeiScanner }: Props) {
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(getApiBaseUrl());

  const handleSaveServerUrl = () => {
    setCustomApiUrl(serverUrlInput);
    setIsConfigOpen(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.logoBadge}>
              <MaterialCommunityIcons name="warehouse" size={24} color="#10b981" />
            </View>
            <View>
              <Text style={styles.brandTitle}>Smart Warehouse</Text>
              <Text style={styles.brandSubtitle}>Hệ Thống Quét Mã Kho Thông Minh</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.configBtn} onPress={() => setIsConfigOpen(true)}>
            <Ionicons name="settings-sharp" size={20} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        {/* Server Connection Pill */}
        <View style={styles.serverPill}>
          <View style={styles.serverDot} />
          <Text style={styles.serverText} numberOfLines={1}>
            API Server: <Text style={styles.serverUrlText}>{getApiBaseUrl()}</Text>
          </Text>
        </View>

        {/* ================= QUY TRÌNH 3 BƯỚC CHẶT CHẼ ================= */}
        <View style={styles.workflowSection}>
          <Text style={styles.workflowSectionTitle}>QUY TRÌNH NHẬP KHO THIẾT BỊ ĐIỆN TỬ</Text>
          
          <View style={styles.workflowTimeline}>
            {/* Bước 1 */}
            <View style={styles.timelineItem}>
              <View style={[styles.timelineBadge, { backgroundColor: '#0284c7' }]}>
                <Text style={styles.timelineNumber}>1</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Khai báo hàng NCC</Text>
                <Text style={styles.timelineDesc}>Quét mã QR kiện hàng bóc tách SKU & dải IMEI</Text>
              </View>
            </View>

            <View style={styles.timelineConnector} />

            {/* Bước 2 */}
            <View style={styles.timelineItem}>
              <View style={[styles.timelineBadge, { backgroundColor: '#d97706' }]}>
                <Text style={styles.timelineNumber}>2</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Quản lý phê duyệt</Text>
                <Text style={styles.timelineDesc}>Ban Quản lý kiểm tra & duyệt số lượng thực tế</Text>
              </View>
            </View>

            <View style={styles.timelineConnector} />

            {/* Bước 3 */}
            <View style={styles.timelineItem}>
              <View style={[styles.timelineBadge, { backgroundColor: '#10b981' }]}>
                <Text style={styles.timelineNumber}>3</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Thủ kho nạp Serial/IMEI</Text>
                <Text style={styles.timelineDesc}>Quét xác nhận mã vật lý từng máy hoàn tất nhập</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ================= CÁC TÁC VỤ QUÉT MÃ CHÍNH ================= */}
        <View style={styles.actionSection}>
          <Text style={styles.sectionHeading}>TÁC VỤ THỦ KHO</Text>

          {/* Card 1: Quét QR Kiện Hàng NCC (Tính năng chính) */}
          <TouchableOpacity style={styles.mainActionCard} onPress={onOpenQRScanner}>
            <View style={styles.mainCardGlow} />
            <View style={styles.mainCardHeader}>
              <View style={styles.actionIconBoxPrimary}>
                <MaterialCommunityIcons name="qrcode-scan" size={30} color="#ffffff" />
              </View>
              <View style={styles.badgeNew}>
                <Text style={styles.badgeNewText}>TÍNH NĂNG MỚI</Text>
              </View>
            </View>

            <Text style={styles.mainCardTitle}>Quét QR Kiện Hàng NCC</Text>
            <Text style={styles.mainCardDesc}>
              Tự động nhận diện nhà cung cấp, mã sản phẩm và trích xuất dải toàn bộ mã Serial/IMEI
              thiết bị trong 1 giây.
            </Text>

            <View style={styles.mainCardFooter}>
              <Text style={styles.mainCardCta}>Mở máy ảnh quét ngay</Text>
              <Ionicons name="arrow-forward" size={18} color="#10b981" />
            </View>
          </TouchableOpacity>

          {/* Card 2: Quét lẻ Barcode/IMEI từng máy */}
          <TouchableOpacity style={styles.subActionCard} onPress={onOpenSingleImeiScanner}>
            <View style={styles.subCardIconBox}>
              <MaterialCommunityIcons name="barcode-scan" size={26} color="#38bdf8" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.subCardTitle}>Quét Barcode / IMEI Lẻ</Text>
              <Text style={styles.subCardDesc}>
                Kiểm tra đối soát mã vạch từng hộp máy khi mở seal kiểm tra
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#64748b" />
          </TouchableOpacity>
        </View>

        {/* Hướng Dẫn Sử Dụng Thao Tác Nhanh */}
        <View style={styles.guideCard}>
          <View style={styles.guideHeader}>
            <Ionicons name="bulb-outline" size={20} color="#f59e0b" />
            <Text style={styles.guideTitle}>Mẹo kiểm kho thực tế</Text>
          </View>
          <Text style={styles.guideContent}>
            Khi nhận lô hàng từ Apple hoặc Samsung, thùng hàng luôn dán tem QR tổng hợp danh sách máy.
            Nhân viên chỉ cần bấm "Quét QR Kiện Hàng NCC" để hệ thống tự động bóc tách 100% IMEI mà
            không cần gõ tay thủ công.
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ================= MODAL CẤU HÌNH SERVER IP ================= */}
      <Modal visible={isConfigOpen} transparent={true} animationType="fade">
        <View style={styles.configModalBackdrop}>
          <View style={styles.configModalBox}>
            <Text style={styles.configModalTitle}>Cấu Hình Địa Chỉ API Backend</Text>
            <Text style={styles.configModalDesc}>
              Nhập địa chỉ máy chủ Spring Boot (ví dụ: http://192.168.1.50:8080/api khi kết nối cùng
              mạng WiFi)
            </Text>

            <TextInput
              style={styles.configInput}
              value={serverUrlInput}
              onChangeText={setServerUrlInput}
              placeholder="http://192.168.1.x:8080/api"
              placeholderTextColor="#64748b"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <View style={styles.configModalActions}>
              <TouchableOpacity
                style={styles.configCancelBtn}
                onPress={() => setIsConfigOpen(false)}
              >
                <Text style={styles.configCancelText}>Đóng</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.configSaveBtn} onPress={handleSaveServerUrl}>
                <Text style={styles.configSaveText}>Lưu cấu hình</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0b1329',
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 24 : 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  brandTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  brandSubtitle: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  configBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#1e293b',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  serverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  serverDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
    marginRight: 8,
  },
  serverText: {
    color: '#94a3b8',
    fontSize: 11,
    flex: 1,
  },
  serverUrlText: {
    color: '#38bdf8',
    fontWeight: 'bold',
  },
  workflowSection: {
    backgroundColor: '#111c38',
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  workflowSectionTitle: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 14,
  },
  workflowTimeline: {
    gap: 2,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timelineBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineNumber: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  timelineDesc: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 1,
  },
  timelineConnector: {
    width: 2,
    height: 14,
    backgroundColor: '#334155',
    marginLeft: 13,
    marginVertical: 2,
  },
  actionSection: {
    marginBottom: 20,
  },
  sectionHeading: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  mainActionCard: {
    backgroundColor: '#131e3d',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1e3a5f',
    marginBottom: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  mainCardGlow: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  mainCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  actionIconBoxPrimary: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  badgeNew: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  badgeNewText: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: 'bold',
  },
  mainCardTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  mainCardDesc: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 16,
  },
  mainCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mainCardCta: {
    color: '#10b981',
    fontSize: 13,
    fontWeight: 'bold',
  },
  subActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111c38',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    gap: 14,
    marginBottom: 12,
  },
  subCardIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  subCardTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  subCardDesc: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  guideCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  guideTitle: {
    color: '#f59e0b',
    fontSize: 13,
    fontWeight: 'bold',
  },
  guideContent: {
    color: '#cbd5e1',
    fontSize: 11,
    lineHeight: 17,
  },
  configModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  configModalBox: {
    width: '100%',
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  configModalTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  configModalDesc: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 14,
  },
  configInput: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 13,
    marginBottom: 16,
  },
  configModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  configCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  configCancelText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: 'bold',
  },
  configSaveBtn: {
    backgroundColor: '#10b981',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  configSaveText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
});

