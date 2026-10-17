import React from 'react';
import {
  Boxes, ClipboardCheck, AlertTriangle, Users,
  TrendingUp, TrendingDown, ArrowRight, Clock,
  Package, CheckCircle2, XCircle, ArrowUpRight, ArrowDownLeft
} from 'lucide-react';
import { useApp } from '../context/AppContext';

function formatCurrency(val) {
  if (val === null || val === undefined) return '0 ₫';
  const num = Number(val);
  if (num >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(2)} Tỷ ₫`;
  }
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)} Tr ₫`;
  }
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);
}

function StatCard({ icon: Icon, label, value, sub, subColor, gradient, delay }) {
  return (
    <div className={`card-dark anim-fade-up ${delay}`} style={{ padding: 24, position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', top: -20, right: -20,
        width: 100, height: 100, borderRadius: '50%',
        background: gradient, opacity: .12, filter: 'blur(20px)',
        pointerEvents: 'none',
      }} />
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>
            {label}
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.5px' }}>
            {value}
          </div>
          {sub && (
            <div style={{ fontSize: 12, fontWeight: 600, color: subColor, marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
              {sub}
            </div>
          )}
        </div>
        <div style={{
          width: 46, height: 46, borderRadius: 13,
          background: gradient, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 6px 20px ${gradient.replace('linear-gradient(135deg,', '').split(',')[0]}33`,
          flexShrink: 0,
        }}>
          <Icon size={20} color="#fff" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard({ search }) {
  const { products, receipts, dashboardStats, auditLogs, setPage } = useApp();

  const totalProducts = dashboardStats?.totalProducts ?? products.length;
  const lowStockCount = dashboardStats?.lowStockCount ?? products.filter(p => p.stock <= 5).length;
  const pendingApprovals = dashboardStats?.pendingApprovalCount ?? receipts.filter(r => r.status === 'CHO_DUYET').length;
  const monthImportTotal = formatCurrency(dashboardStats?.monthImportTotal || 0);
  const monthExportTotal = formatCurrency(dashboardStats?.monthExportTotal || 0);

  const recentReceipts = (receipts || []).slice(0, 5);
  const recentLogs = (auditLogs || []).slice(0, 6);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Top stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <StatCard
          icon={Boxes}
          label="Mặt hàng công nghệ"
          value={totalProducts}
          sub="Đang quản lý trong kho"
          subColor="#94a3b8"
          gradient="linear-gradient(135deg, #6366f1, #8b5cf6)"
          delay="d-0"
        />
        <StatCard
          icon={AlertTriangle}
          label="Cảnh báo tồn kho thấp"
          value={lowStockCount}
          sub={lowStockCount > 0 ? "Cần lập phiếu nhập gấp" : "Tồn kho an toàn"}
          subColor={lowStockCount > 0 ? "#fb7185" : "#34d399"}
          gradient="linear-gradient(135deg, #f43f5e, #fb7185)"
          delay="d-60"
        />
        <StatCard
          icon={ClipboardCheck}
          label="Phiếu chờ duyệt"
          value={pendingApprovals}
          sub="Cần Quản lý kho xử lý"
          subColor="#fbbf24"
          gradient="linear-gradient(135deg, #f59e0b, #d97706)"
          delay="d-120"
        />
        <StatCard
          icon={TrendingUp}
          label="Tổng giá trị nhập tháng"
          value={monthImportTotal}
          sub={`Xuất kho: ${monthExportTotal}`}
          subColor="#34d399"
          gradient="linear-gradient(135deg, #10b981, #059669)"
          delay="d-180"
        />
      </div>

      {/* Main 2-column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>

        {/* Left: Recent Receipts */}
        <div className="card-dark anim-fade-up d-120" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>Phiếu Nhập - Xuất gần đây</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Được đồng bộ trực tiếp từ máy chủ Backend</div>
            </div>
            <button
              className="btn-ghost"
              style={{ fontSize: 12 }}
              onClick={() => setPage('approvals')}
            >
              Xem tất cả <ArrowRight size={13} />
            </button>
          </div>

          {recentReceipts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b', fontSize: 13 }}>
              Chưa có phiếu nhập xuất nào trong hệ thống.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentReceipts.map((r) => {
                const isImport = r.type === 'NHAP_KHO';
                const isApproved = r.status === 'DA_DUYET';
                const isPending = r.status === 'CHO_DUYET';

                return (
                  <div
                    key={r.id || r.code}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      background: 'rgba(255,255,255,.02)',
                      border: '1px solid rgba(255,255,255,.06)',
                      borderRadius: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 38, height: 38, borderRadius: 10,
                        background: isImport ? 'rgba(99,102,241,.15)' : 'rgba(16,185,129,.15)',
                        border: isImport ? '1px solid rgba(99,102,241,.3)' : '1px solid rgba(16,185,129,.3)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: isImport ? '#818cf8' : '#34d399',
                      }}>
                        {isImport ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 13.5, fontWeight: 700, color: '#f1f5f9' }}>{r.code}</span>
                          <span style={{
                            fontSize: 10.5, fontWeight: 600, padding: '2px 6px', borderRadius: 6,
                            background: isImport ? 'rgba(99,102,241,.2)' : 'rgba(16,185,129,.2)',
                            color: isImport ? '#a5b4fc' : '#6ee7b7',
                          }}>
                            {isImport ? 'Nhập kho' : 'Xuất kho'}
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 3 }}>
                          Tạo bởi: <strong style={{ color: '#94a3b8' }}>{r.createdByName || 'Nhân viên'}</strong> • {r.supplierName ? `NCC: ${r.supplierName}` : `${r.totalQuantity || 0} sản phẩm`}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9' }}>
                        {formatCurrency(r.totalAmount)}
                      </div>
                      <div style={{ marginTop: 4 }}>
                        <span className={`badge ${isApproved ? 'badge-success' : isPending ? 'badge-warning' : 'badge-danger'}`} style={{ fontSize: 10.5 }}>
                          {isApproved ? 'Đã duyệt' : isPending ? 'Chờ duyệt' : 'Từ chối'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Audit Log / System Activity */}
        <div className="card-dark anim-fade-up d-180" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>Nhật ký hoạt động</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Lịch sử kiểm toán hệ thống</div>
            </div>
            <Clock size={16} color="#64748b" />
          </div>

          {recentLogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 0', color: '#64748b', fontSize: 12 }}>
              Chưa có nhật ký hoạt động nào.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recentLogs.map((log, i) => (
                <div key={log.id || i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{
                    width: 7, height: 7, borderRadius: '50%',
                    background: '#818cf8',
                    marginTop: 6, flexShrink: 0,
                    boxShadow: '0 0 6px #818cf8',
                  }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.4 }}>
                      <strong style={{ color: '#f1f5f9' }}>{log.user?.fullName || log.user?.username || 'Hệ thống'}</strong>: {log.description || log.action}
                    </div>
                    <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 2 }}>
                      {log.createdAt ? new Date(log.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Vừa xong'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
