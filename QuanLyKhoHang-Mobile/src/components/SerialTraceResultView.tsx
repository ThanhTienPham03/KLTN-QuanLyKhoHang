import React from 'react';
import { StyleSheet, Text, View, Platform } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SerialTraceResponse } from '../types';

interface Props {
  data: SerialTraceResponse;
}

const formatCurrency = (val?: number | null) => {
  if (val === undefined || val === null) return '0 đ';
  return Number(val).toLocaleString('vi-VN') + ' đ';
};

const formatDateTime = (iso?: string | null) => {
  if (!iso) return 'Chưa ghi nhận';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN');
};

const cleanRecipient = (raw?: string | null) => {
  if (!raw) return 'Chưa xác định';
  const cleaned = raw
    .split(/\s*-\s*Lý do:/i)[0]
    .replace(/^Xuất kho cho\s+/i, '')
    .trim();
  return cleaned || raw;
};

const getStatusMeta = (status?: string) => {
  switch (status) {
    case 'IN_STOCK':
      return {
        label: 'Đang trong kho',
        bg: '#ecfdf5',
        border: '#a7f3d0',
        text: '#047857',
        dot: '#10b981',
      };
    case 'PENDING_IN':
      return {
        label: 'Chờ nghiệm thu nhập kho',
        bg: '#fffbeb',
        border: '#fde68a',
        text: '#b45309',
        dot: '#f59e0b',
      };
    case 'PENDING_OUT':
      return {
        label: 'Đang chờ duyệt xuất kho',
        bg: '#fff7ed',
        border: '#fed7aa',
        text: '#c2410c',
        dot: '#f97316',
      };
    case 'EXPORTED':
    case 'ISSUED':
      return {
        label: 'Đã xuất kho',
        bg: '#eff6ff',
        border: '#bfdbfe',
        text: '#1d4ed8',
        dot: '#3b82f6',
      };
    case 'DEFECTIVE':
      return {
        label: 'Hàng lỗi kỹ thuật',
        bg: '#fff1f2',
        border: '#fecdd3',
        text: '#be123c',
        dot: '#f43f5e',
      };
    default:
      return {
        label: status || 'Không xác định',
        bg: '#f1f5f9',
        border: '#cbd5e1',
        text: '#334155',
        dot: '#64748b',
      };
  }
};

export default function SerialTraceResultView({ data }: Props) {
  const statusMeta = getStatusMeta(data.status);
  const historyList = data.history || [];

  return (
    <View style={styles.wrapper}>
      {/* Box 1: Chứng chỉ Nguồn gốc Nhà cung cấp & Trạng thái */}
      <View style={styles.provenanceCard}>
        <View style={styles.provenanceHeader}>
          <View style={styles.provenanceTag}>
            <MaterialCommunityIcons name="shield-check" size={14} color="#ffffff" />
            <Text style={styles.provenanceTagText}>XÁC THỰC NGUỒN GỐC</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: statusMeta.bg, borderColor: statusMeta.border },
            ]}
          >
            <View style={[styles.statusDot, { backgroundColor: statusMeta.dot }]} />
            <Text style={[styles.statusText, { color: statusMeta.text }]}>{statusMeta.label}</Text>
          </View>
        </View>

        <View style={styles.supplierRow}>
          <View style={styles.supplierIconBox}>
            <MaterialCommunityIcons name="office-building" size={24} color="#ffffff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.supplierCaption}>NHÀ CUNG CẤP CHÍNH THỨC</Text>
            <Text style={styles.supplierName}>{data.supplierName || 'Chưa liên kết NCC'}</Text>
            {!!data.supplierCode && (
              <Text style={styles.supplierCode}>Mã NCC: {data.supplierCode}</Text>
            )}
          </View>
        </View>

        {(data.supplierPhone || data.supplierEmail || data.supplierAddress) && (
          <View style={styles.supplierContactBox}>
            {!!data.supplierPhone && (
              <View style={styles.contactRow}>
                <Ionicons name="call-outline" size={14} color="#047857" />
                <Text style={styles.contactText}>{data.supplierPhone}</Text>
              </View>
            )}
            {!!data.supplierEmail && (
              <View style={styles.contactRow}>
                <Ionicons name="mail-outline" size={14} color="#047857" />
                <Text style={styles.contactText}>{data.supplierEmail}</Text>
              </View>
            )}
            {!!data.supplierAddress && (
              <View style={styles.contactRow}>
                <Ionicons name="location-outline" size={14} color="#047857" />
                <Text style={styles.contactText}>{data.supplierAddress}</Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Box 2: Thông tin Thiết bị / Sản phẩm */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="cellphone-check" size={19} color="#2563eb" />
          <Text style={styles.cardTitle}>Thông Tin Thiết Bị</Text>
        </View>

        <View style={styles.serialCodeBox}>
          <Text style={styles.serialLabel}>MÃ SERIAL / IMEI</Text>
          <Text style={styles.serialValue} selectable>{data.serialNumber}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Sản phẩm:</Text>
          <Text style={[styles.infoValue, { fontWeight: '700' }]}>{data.productName || '—'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Mã SKU:</Text>
          <Text style={[styles.infoValue, styles.monoText]}>{data.productCode || '—'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Danh mục:</Text>
          <Text style={styles.infoValue}>{data.categoryName || 'Thiết bị'}</Text>
        </View>
        {data.unitPrice !== undefined && data.unitPrice !== null && (
          <View style={[styles.infoRow, styles.noBorderBottom]}>
            <Text style={styles.infoLabel}>Giá niêm yết:</Text>
            <Text style={[styles.infoValue, { color: '#059669', fontWeight: '700' }]}>
              {formatCurrency(data.unitPrice)}
            </Text>
          </View>
        )}
      </View>

      {/* Box 3: Chứng từ Nhập kho (Gốc) */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="file-document-check-outline" size={19} color="#4f46e5" />
          <Text style={styles.cardTitle}>Chứng Từ Nhập Kho (Gốc)</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Số phiếu nhập:</Text>
          <View style={styles.codeBadgeIndigo}>
            <Text style={styles.codeBadgeIndigoText}>{data.receiptCode || 'Chưa liên kết'}</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Thời gian nhập:</Text>
          <Text style={styles.infoValue}>{formatDateTime(data.receiptDate)}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Người lập phiếu:</Text>
          <Text style={styles.infoValue}>{data.receiptCreatedBy || 'N/A'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Người duyệt:</Text>
          <Text style={[styles.infoValue, { color: '#059669', fontWeight: '700' }]}>
            {data.receiptConfirmedBy || 'Chưa duyệt'}
          </Text>
        </View>
        {data.importUnitCost !== undefined && data.importUnitCost !== null && (
          <View style={[styles.infoRow, !data.receiptNote && styles.noBorderBottom]}>
            <Text style={styles.infoLabel}>Giá vốn nhập NCC:</Text>
            <Text style={[styles.infoValue, { fontWeight: '700' }]}>
              {formatCurrency(data.importUnitCost)}
            </Text>
          </View>
        )}
        {!!data.receiptNote && (
          <View style={styles.noteBox}>
            <Text style={styles.noteText}>Ghi chú: "{data.receiptNote}"</Text>
          </View>
        )}
      </View>

      {/* Box 4: Hồ sơ Xuất kho (nếu đã tạo/xuất) */}
      {!!data.issueCode && (
        <View style={[styles.card, styles.issueCard]}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="truck-delivery-outline" size={19} color="#0284c7" />
            <Text style={[styles.cardTitle, { color: '#0c4a6e' }]}>Hồ Sơ Xuất Kho</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Số phiếu xuất:</Text>
            <View style={styles.codeBadgeBlue}>
              <Text style={styles.codeBadgeBlueText}>{data.issueCode}</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Ngày xuất kho:</Text>
            <Text style={styles.infoValue}>{formatDateTime(data.issueDate)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Đơn vị / Khách nhận:</Text>
            <Text style={[styles.infoValue, { fontWeight: '700' }]}>
              {cleanRecipient(data.recipient)}
            </Text>
          </View>
          <View style={[styles.infoRow, styles.noBorderBottom]}>
            <Text style={styles.infoLabel}>Người lập / duyệt xuất:</Text>
            <Text style={styles.infoValue}>
              {data.issueConfirmedBy || data.issueCreatedBy || 'N/A'}
            </Text>
          </View>
        </View>
      )}

      {/* Box 5: Lịch sử Thẻ kho điện tử */}
      {historyList.length > 0 && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="time-outline" size={19} color="#475569" />
            <Text style={styles.cardTitle}>Lịch Sử Thẻ Kho Điện Tử</Text>
          </View>

          <View style={styles.timelineList}>
            {historyList.map((item, idx) => {
              const isReceipt = item.transactionType === 'RECEIPT';
              const isIssue = item.transactionType === 'ISSUE';
              return (
                <View key={idx} style={styles.timelineRow}>
                  <View
                    style={[
                      styles.timelineDot,
                      { backgroundColor: isReceipt ? '#10b981' : isIssue ? '#2563eb' : '#64748b' },
                    ]}
                  />
                  <View style={styles.timelineContent}>
                    <View style={styles.timelineTop}>
                      <Text style={styles.timelineAction}>
                        {isReceipt ? 'Nhập kho từ NCC' : isIssue ? 'Xuất kho' : item.transactionType}
                      </Text>
                      {!!item.referenceCode && (
                        <Text style={styles.timelineRef}>{item.referenceCode}</Text>
                      )}
                    </View>
                    <View style={styles.timelineMeta}>
                      <Text style={styles.timelineMetaText}>
                        {item.employeeName || 'Hệ thống'}
                      </Text>
                      <Text style={styles.timelineDate}>{formatDateTime(item.transactionDate)}</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 14,
  },
  provenanceCard: {
    backgroundColor: '#f0fdf4',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#34d399',
  },
  provenanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  provenanceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#059669',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  provenanceTagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  supplierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  supplierIconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#059669',
    justifyContent: 'center',
    alignItems: 'center',
  },
  supplierCaption: {
    fontSize: 10,
    fontWeight: '800',
    color: '#065f46',
    letterSpacing: 0.6,
  },
  supplierName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 2,
  },
  supplierCode: {
    fontSize: 11,
    color: '#047857',
    fontWeight: '600',
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  supplierContactBox: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#bbf7d0',
    gap: 5,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contactText: {
    fontSize: 12,
    color: '#334155',
    flex: 1,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  issueCard: {
    backgroundColor: '#f8fafc',
    borderColor: '#93c5fd',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 10,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  serialCodeBox: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginBottom: 10,
  },
  serialLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.5,
  },
  serialValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1d4ed8',
    marginTop: 3,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 10,
  },
  noBorderBottom: {
    borderBottomWidth: 0,
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    color: '#0f172a',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
  },
  monoText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  codeBadgeIndigo: {
    backgroundColor: '#eef2ff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#c7d2fe',
  },
  codeBadgeIndigoText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4338ca',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  codeBadgeBlue: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  codeBadgeBlueText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0369a1',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  noteBox: {
    marginTop: 8,
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  noteText: {
    fontSize: 12,
    color: '#475569',
    fontStyle: 'italic',
  },
  timelineList: {
    gap: 10,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  timelineDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginTop: 5,
  },
  timelineContent: {
    flex: 1,
    gap: 4,
  },
  timelineTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  timelineAction: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  timelineRef: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563eb',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  timelineMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  timelineMetaText: {
    fontSize: 11,
    color: '#475569',
  },
  timelineDate: {
    fontSize: 11,
    color: '#64748b',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
});
