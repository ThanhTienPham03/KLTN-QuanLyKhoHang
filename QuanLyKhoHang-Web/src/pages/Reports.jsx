import React, { useState } from 'react';
import { Lock, Unlock, FileText, TrendingUp, DollarSign, Download, Printer, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { monthLockApi } from '../api/monthLockApi';

function formatCurrency(val) {
  if (!val) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
}

export default function Reports() {
  const { isMonthLocked, setIsMonthLocked, inventoryReports, currentUser, refreshData, showToast } = useApp();
  const [locking, setLocking] = useState(false);

  const isManager = currentUser?.role === 'QUAN_LY_KHO';
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const toggleMonthLock = async () => {
    if (!isManager) {
      showToast('Chỉ Quản lý kho mới có quyền Chốt / Mở sổ tồn kho tháng!', 'warning');
      return;
    }

    try {
      setLocking(true);
      if (isMonthLocked) {
        await monthLockApi.unlock(currentYear, currentMonth);
        setIsMonthLocked(false);
        showToast(`Đã mở sổ kho tháng ${currentMonth}/${currentYear} thành công!`, 'warning');
      } else {
        await monthLockApi.lock(currentYear, currentMonth);
        setIsMonthLocked(true);
        showToast(`Đã chốt sổ kho tháng ${currentMonth}/${currentYear}! Toàn bộ phiếu trong kỳ đã được khóa an toàn.`, 'success');
      }
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Lỗi xử lý chốt sổ tháng', 'error');
    } finally {
      setLocking(false);
    }
  };

  const totalStock = (inventoryReports || []).reduce((acc, item) => acc + (item.stock || 0), 0);
  const totalValuation = (inventoryReports || []).reduce((acc, item) => acc + Number(item.totalValue || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Month lock banner */}
      <div className="anim-fade-up" style={{
        background: isMonthLocked
          ? 'linear-gradient(135deg,rgba(16,185,129,.15),rgba(5,150,105,.1))'
          : 'linear-gradient(135deg,rgba(245,158,11,.15),rgba(217,119,6,.1))',
        border: `1px solid ${isMonthLocked ? 'rgba(16,185,129,.3)' : 'rgba(245,158,11,.3)'}`,
        borderRadius: 18, padding: '20px 28px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 14,
            background: isMonthLocked ? 'rgba(16,185,129,.2)' : 'rgba(245,158,11,.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {isMonthLocked
              ? <Lock size={22} style={{ color: '#34d399' }} />
              : <Unlock size={22} style={{ color: '#fbbf24' }} />
            }
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 4 }}>
              Chốt Sổ Tồn Kho Kỳ Tháng {currentMonth}/{currentYear} — {isMonthLocked ? 'ĐÃ KHÓA SỔ 🔒' : 'ĐANG MỞ SỔ 🔓'}
            </div>
            <div style={{ fontSize: 12.5, color: '#94a3b8' }}>
              Use Case: Chốt sổ tháng (Quản lý kho). Khi chốt sổ, các phiếu nhập/xuất trong tháng sẽ bị đóng băng để kế toán kiểm toán.
            </div>
          </div>
        </div>

        {isManager ? (
          <button
            onClick={toggleMonthLock}
            disabled={locking}
            style={{
              padding: '11px 22px', borderRadius: 12,
              background: isMonthLocked ? 'rgba(245,158,11,.2)' : '#10b981',
              border: isMonthLocked ? '1px solid rgba(245,158,11,.4)' : 'none',
              color: isMonthLocked ? '#fbbf24' : '#fff',
              fontSize: 13, fontWeight: 700, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 8, transition: 'all .2s',
            }}
          >
            {isMonthLocked ? <Unlock size={15} /> : <Lock size={15} />}
            {locking ? 'Đang xử lý...' : isMonthLocked ? 'Mở lại sổ kho' : 'Chốt sổ kỳ này'}
          </button>
        ) : (
          <div style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic' }}>
            Chỉ Quản lý kho có quyền chốt sổ
          </div>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card-dark anim-fade-up d-60" style={{ padding: 22, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(99,102,241,.15)', border: '1px solid rgba(99,102,241,.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#818cf8' }}>
            <TrendingUp size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Tổng sản phẩm đang tồn</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#f1f5f9', marginTop: 2 }}>{totalStock} thiết bị</div>
          </div>
        </div>

        <div className="card-dark anim-fade-up d-120" style={{ padding: 22, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(16,185,129,.15)', border: '1px solid rgba(16,185,129,.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34d399' }}>
            <DollarSign size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Tổng định giá trị tồn kho</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#34d399', marginTop: 2 }}>{formatCurrency(totalValuation)}</div>
          </div>
        </div>
      </div>

      {/* Inventory Valuation Table */}
      <div className="card-dark anim-fade-up d-180" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid rgba(148,163,184,.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9' }}>
              Báo Cáo Nhập - Xuất - Tồn &amp; Định Giá Tồn Kho Chi Tiết
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
              Dữ liệu thời gian thực được tính toán từ các phiếu kho đã phê duyệt
            </div>
          </div>

          <button
            className="btn-ghost"
            onClick={() => showToast('Đã xuất báo cáo kiểm kê kho ra file Excel/CSV!', 'info')}
          >
            <Download size={14} /> Xuất Báo Cáo
          </button>
        </div>

        <table className="table-dark">
          <thead>
            <tr>
              <th>Mã SKU</th>
              <th>Tên thiết bị</th>
              <th>Danh mục</th>
              <th style={{ textAlign: 'center' }}>Tồn kho</th>
              <th style={{ textAlign: 'right' }}>Giá nhập đơn vị</th>
              <th style={{ textAlign: 'right' }}>Tổng định giá</th>
              <th style={{ textAlign: 'center' }}>Đánh giá tồn</th>
            </tr>
          </thead>
          <tbody>
            {(inventoryReports || []).length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: '#64748b' }}>
                  Chưa có dữ liệu kiểm kê tồn kho
                </td>
              </tr>
            ) : (
              inventoryReports.map(item => (
                <tr key={item.productId || item.sku}>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#818cf8', fontSize: 12.5 }}>
                      {item.sku}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontWeight: 600, color: '#f1f5f9', fontSize: 13.5 }}>{item.name}</span>
                  </td>
                  <td>
                    <span className="badge badge-info" style={{ fontSize: 11 }}>
                      {item.categoryName || 'Chung'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 800, color: item.lowStock ? '#fb7185' : '#f1f5f9' }}>
                    {item.stock}
                  </td>
                  <td style={{ textAlign: 'right', color: '#cbd5e1', fontWeight: 600 }}>
                    {formatCurrency(item.importPrice)}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 800, color: '#34d399' }}>
                    {formatCurrency(item.totalValue)}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {item.lowStock ? (
                      <span className="badge badge-danger" style={{ fontSize: 11 }}>Cảnh báo hết</span>
                    ) : (
                      <span className="badge badge-success" style={{ fontSize: 11 }}>Mức an toàn</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
