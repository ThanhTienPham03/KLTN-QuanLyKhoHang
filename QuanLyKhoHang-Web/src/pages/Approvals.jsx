import React, { useState } from 'react';
import { Check, X, Building2, Plus, Trash2, Eye, ShieldCheck, AlertCircle, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { receiptApi } from '../api/receiptApi';
import { supplierApi } from '../api/supplierApi';

function formatCurrency(val) {
  if (!val) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
}

// Modal xem chi tiết phiếu và danh sách IMEI
function ReceiptDetailModal({ receipt, onClose, onApprove, onReject, isManager }) {
  const [rejectNote, setRejectNote] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  if (!receipt) return null;

  const isPending = receipt.status === 'CHO_DUYET';

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" style={{ maxWidth: 640 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>
              Chi tiết phiếu: {receipt.code}
            </h3>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
              {receipt.type === 'NHAP_KHO' ? 'Phiếu Nhập Kho' : 'Phiếu Xuất Kho'} • Tạo ngày: {new Date(receipt.createdAt).toLocaleString('vi-VN')}
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <X size={18} />
          </button>
        </div>

        {/* Info Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: 'rgba(255,255,255,.02)', padding: 14, borderRadius: 12, marginBottom: 16 }}>
          <div>
            <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase' }}>Người lập phiếu:</span>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>{receipt.createdByName || 'Nhân viên kho'}</div>
          </div>
          <div>
            <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase' }}>Nhà cung cấp / Đối tác:</span>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>{receipt.supplierName || 'N/A (Xuất kho)'}</div>
          </div>
          <div>
            <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase' }}>Trạng thái:</span>
            <div>
              <span className={`badge ${receipt.status === 'DA_DUYET' ? 'badge-success' : receipt.status === 'CHO_DUYET' ? 'badge-warning' : 'badge-danger'}`}>
                {receipt.status === 'DA_DUYET' ? 'Đã duyệt' : receipt.status === 'CHO_DUYET' ? 'Chờ duyệt' : 'Từ chối'}
              </span>
            </div>
          </div>
          <div>
            <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase' }}>Tổng giá trị:</span>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#34d399' }}>{formatCurrency(receipt.totalAmount)}</div>
          </div>
        </div>

        {receipt.note && (
          <div style={{ fontSize: 12.5, color: '#94a3b8', marginBottom: 16, fontStyle: 'italic' }}>
            💬 Ghi chú: {receipt.note}
          </div>
        )}

        {/* Details list */}
        <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 8 }}>
          Danh sách mặt hàng &amp; Mã IMEI / Serial
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 250, overflowY: 'auto', marginBottom: 20 }}>
          {(receipt.details || []).map((d, idx) => (
            <div key={d.id || idx} style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.06)', padding: 12, borderRadius: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontWeight: 600, color: '#f1f5f9', fontSize: 13 }}>{d.productName}</span>
                  <span style={{ marginLeft: 8, fontSize: 11, color: '#818cf8', fontFamily: 'monospace' }}>[{d.productSku}]</span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#e2e8f0' }}>
                  SL: {d.quantity} × {formatCurrency(d.unitPrice)}
                </div>
              </div>

              {d.imeiSerials && d.imeiSerials.length > 0 && (
                <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {d.imeiSerials.map((im, i) => (
                    <span key={i} style={{ fontSize: 10.5, fontFamily: 'monospace', background: 'rgba(99,102,241,.15)', border: '1px solid rgba(99,102,241,.3)', color: '#c7d2fe', padding: '2px 6px', borderRadius: 6 }}>
                      {im}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Actions for Manager */}
        {isManager && isPending && (
          <div style={{ borderTop: '1px solid rgba(255,255,255,.08)', paddingTop: 16 }}>
            {showRejectInput ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input
                  className="input-dark"
                  placeholder="Nhập lý do từ chối phê duyệt..."
                  value={rejectNote}
                  onChange={e => setRejectNote(e.target.value)}
                  autoFocus
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowRejectInput(false)}>
                    Hủy bỏ
                  </button>
                  <button
                    className="btn-primary"
                    style={{ flex: 1, justifyContent: 'center', background: '#e11d48' }}
                    onClick={() => onReject(receipt.id, rejectNote)}
                  >
                    Xác nhận từ chối
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  className="btn-ghost"
                  style={{ flex: 1, justifyContent: 'center', color: '#fb7185' }}
                  onClick={() => setShowRejectInput(true)}
                >
                  <X size={15} /> Từ chối duyệt
                </button>
                <button
                  className="btn-primary"
                  style={{ flex: 1, justifyContent: 'center', background: '#10b981' }}
                  onClick={() => onApprove(receipt.id)}
                >
                  <Check size={15} /> Phê duyệt phiếu này
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Approvals({ search }) {
  const { receipts, suppliers, currentUser, refreshData, showToast } = useApp();
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  // Supplier form state
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supTax, setSupTax] = useState('');
  const [supAddress, setSupAddress] = useState('');

  const isManager = currentUser?.role === 'QUAN_LY_KHO';

  const handleApprove = async (id) => {
    try {
      await receiptApi.approve(id, 'Duyệt bởi ' + (currentUser?.fullName || 'Quản lý kho'));
      showToast('Phê duyệt phiếu kho thành công! Đã cập nhật tồn kho & IMEI.', 'success');
      setSelectedReceipt(null);
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Lỗi phê duyệt phiếu', 'error');
    }
  };

  const handleReject = async (id, note) => {
    try {
      await receiptApi.reject(id, note || 'Không đủ điều kiện nhập/xuất');
      showToast('Đã từ chối phiếu kho thành công.', 'info');
      setSelectedReceipt(null);
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Lỗi từ chối phiếu', 'error');
    }
  };

  const handleAddSupplier = async (e) => {
    e.preventDefault();
    if (!supName.trim()) {
      showToast('Vui lòng nhập tên nhà cung cấp!', 'warning');
      return;
    }
    try {
      await supplierApi.create({
        name: supName.trim(),
        phone: supPhone.trim() || '028.3999.8888',
        taxCode: supTax.trim() || '0301239999',
        address: supAddress.trim() || 'TP. Hồ Chí Minh',
        active: true,
      });
      showToast(`Đã thêm nhà cung cấp: ${supName}`);
      setSupName(''); setSupPhone(''); setSupTax(''); setSupAddress('');
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Lỗi thêm nhà cung cấp', 'error');
    }
  };

  const handleRemoveSupplier = async (id) => {
    if (!isManager) {
      showToast('Chỉ Quản lý kho mới có quyền xóa nhà cung cấp!', 'warning');
      return;
    }
    try {
      await supplierApi.delete(id);
      showToast('Đã ngưng hoạt động nhà cung cấp này!', 'info');
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Lỗi xóa nhà cung cấp', 'error');
    }
  };

  const filtered = search
    ? (receipts || []).filter(r =>
        (r.code && r.code.toLowerCase().includes(search.toLowerCase())) ||
        (r.createdByName && r.createdByName.toLowerCase().includes(search.toLowerCase())) ||
        (r.supplierName && r.supplierName.toLowerCase().includes(search.toLowerCase()))
      )
    : (receipts || []);

  const pendingCount = (receipts || []).filter(r => r.status === 'CHO_DUYET').length;
  const approvedCount = (receipts || []).filter(r => r.status === 'DA_DUYET').length;
  const rejectedCount = (receipts || []).filter(r => r.status === 'TU_CHOI').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Receipts Table */}
      <div className="card-dark anim-fade-up" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid rgba(148,163,184,.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center', background: 'rgba(245,158,11,.1)', border: '1px solid rgba(245,158,11,.2)', borderRadius: 8, padding: '4px 10px', fontSize: 11, fontWeight: 600, color: '#fbbf24', marginBottom: 6 }}>
              Use Case: Duyệt phiếu → Duyệt / Từ chối phiếu nhập-xuất (Quản lý kho)
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9' }}>
              Quy Trình Phê Duyệt Phiếu Nhập &amp; Xuất Kho
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <span className="badge badge-warning">Chờ duyệt: {pendingCount}</span>
            <span className="badge badge-success">Đã duyệt: {approvedCount}</span>
            <span className="badge badge-danger">Từ chối: {rejectedCount}</span>
          </div>
        </div>

        <table className="table-dark">
          <thead>
            <tr>
              <th>Mã phiếu</th>
              <th>Loại phiếu</th>
              <th>Người lập phiếu</th>
              <th>Nhà cung cấp / Đối tác</th>
              <th style={{ textAlign: 'center' }}>Số lượng</th>
              <th style={{ textAlign: 'right' }}>Tổng giá trị</th>
              <th style={{ textAlign: 'center' }}>Trạng thái</th>
              <th style={{ textAlign: 'center' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '36px 0', color: '#64748b' }}>
                  Chưa có phiếu kho nào trong hệ thống
                </td>
              </tr>
            ) : (
              filtered.map(r => {
                const isApproved = r.status === 'DA_DUYET';
                const isPending = r.status === 'CHO_DUYET';
                const isImport = r.type === 'NHAP_KHO';

                return (
                  <tr key={r.id || r.code}>
                    <td>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#818cf8', fontSize: 13 }}>
                        {r.code}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${isImport ? 'badge-info' : 'badge-success'}`} style={{ fontSize: 11 }}>
                        {isImport ? 'Nhập kho' : 'Xuất kho'}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#f1f5f9', fontSize: 13 }}>{r.createdByName || 'Nhân viên'}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : ''}
                      </div>
                    </td>
                    <td>
                      <span style={{ color: '#cbd5e1', fontSize: 12.5 }}>
                        {r.supplierName || '—'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#f1f5f9' }}>
                      {r.totalQuantity || 0}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#34d399' }}>
                      {formatCurrency(r.totalAmount)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`badge ${isApproved ? 'badge-success' : isPending ? 'badge-warning' : 'badge-danger'}`}>
                        {isApproved ? 'Đã duyệt' : isPending ? 'Chờ duyệt' : 'Từ chối'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        onClick={() => setSelectedReceipt(r)}
                        style={{
                          background: 'rgba(99,102,241,.15)', border: '1px solid rgba(99,102,241,.3)',
                          color: '#a5b4fc', padding: '5px 12px', borderRadius: 8, cursor: 'pointer',
                          display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600,
                        }}
                      >
                        <Eye size={13} /> Chi tiết {isManager && isPending && '& Duyệt'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Suppliers Management Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
        {/* Suppliers List */}
        <div className="card-dark anim-fade-up d-120" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>Danh sách Nhà Cung Cấp Phân Phối</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Đối tác cung ứng thiết bị công nghệ chính hãng</div>
            </div>
            <Building2 size={18} color="#818cf8" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {suppliers.map(s => (
              <div
                key={s.id || s.code}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 16px', background: 'rgba(255,255,255,.02)',
                  border: '1px solid rgba(255,255,255,.06)', borderRadius: 12,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#818cf8', fontSize: 12 }}>
                      {s.code}
                    </span>
                    <span style={{ fontSize: 13.5, fontWeight: 600, color: '#f1f5f9' }}>{s.name}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 3 }}>
                    Hotline: {s.phone || '028.xxxx.xxxx'} • ĐC: {s.address || 'Toàn quốc'}
                  </div>
                </div>

                {isManager && (
                  <button
                    onClick={() => handleRemoveSupplier(s.id)}
                    title="Ngưng hợp tác"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 6 }}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Add Supplier Form */}
        {isManager && (
          <div className="card-dark anim-fade-up d-180" style={{ padding: 24 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9', marginBottom: 4 }}>
              Thêm Nhà Cung Cấp Mới
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 16 }}>
              Lưu trữ danh bạ NCC ủy quyền chính thức
            </div>

            <form onSubmit={handleAddSupplier} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 4 }}>TÊN ĐỐI TÁC *</label>
                <input
                  className="input-dark"
                  placeholder="VD: Digiworld Corporation"
                  value={supName}
                  onChange={e => setSupName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 4 }}>SỐ ĐIỆN THOẠI</label>
                <input
                  className="input-dark"
                  placeholder="028.3999.xxxx"
                  value={supPhone}
                  onChange={e => setSupPhone(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 4 }}>MÃ SỐ THUẾ</label>
                <input
                  className="input-dark"
                  placeholder="030xxxxxxx"
                  value={supTax}
                  onChange={e => setSupTax(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 4 }}>ĐỊA CHỈ TRỤ SỞ</label>
                <input
                  className="input-dark"
                  placeholder="Quận 1, TP. Hồ Chí Minh"
                  value={supAddress}
                  onChange={e => setSupAddress(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ justifyContent: 'center', marginTop: 6 }}>
                <Plus size={14} /> Lưu Nhà Cung Cấp
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Detail & Approval Modal */}
      {selectedReceipt && (
        <ReceiptDetailModal
          receipt={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
          onApprove={handleApprove}
          onReject={handleReject}
          isManager={isManager}
        />
      )}
    </div>
  );
}
