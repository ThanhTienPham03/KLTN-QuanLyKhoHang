import React, { useState, useEffect } from 'react';
import { Keyboard, Save, FileText, X, Plus, Check, AlertCircle, Scan, Tag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { receiptApi } from '../api/receiptApi';

export default function Inventory() {
  const { products, suppliers, isMonthLocked, refreshData, showToast } = useApp();

  const [receiptType, setReceiptType] = useState('NHAP_KHO'); // NHAP_KHO | XUAT_KHO
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [selectedSupplierId, setSelectedSupplierId] = useState(suppliers[0]?.id || '');
  const [unitPrice, setUnitPrice] = useState('');
  const [note, setNote] = useState('');
  const [imeiInput, setImeiInput] = useState('');
  const [imeiList, setImeiList] = useState([]);
  const [availableImeis, setAvailableImeis] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [manualQty, setManualQty] = useState(1); // Số lượng khi sản phẩm không cần IMEI

  const selectedProduct = products.find(p => String(p.id) === String(selectedProductId)) || products[0];

  // Set default price when product changes
  useEffect(() => {
    if (selectedProduct) {
      setUnitPrice(selectedProduct.importPrice || 0);
    }
  }, [selectedProduct]);

  // Load in-stock IMEIs when doing XUAT_KHO
  useEffect(() => {
    if (receiptType === 'XUAT_KHO' && selectedProduct?.id) {
      receiptApi.getAvailableImeis(selectedProduct.id)
        .then(res => setAvailableImeis(Array.isArray(res) ? res : []))
        .catch(() => setAvailableImeis([]));
    } else {
      setAvailableImeis([]);
    }
  }, [receiptType, selectedProduct]);

  const handleAddImei = (e) => {
    if (e) e.preventDefault();
    const val = imeiInput.trim().toUpperCase();
    if (!val) {
      showToast('Vui lòng nhập mã Serial / IMEI!', 'warning');
      return;
    }
    if (imeiList.includes(val)) {
      showToast('Mã IMEI này đã có trong danh sách phiếu!', 'error');
      return;
    }
    if (val.length < 8) {
      showToast('Mã IMEI thường có từ 8 - 15 ký tự!', 'warning');
      return;
    }
    if (receiptType === 'XUAT_KHO' && availableImeis.length > 0 && !availableImeis.includes(val)) {
      showToast(`Mã ${val} không nằm trong danh sách đang tồn kho!`, 'error');
      return;
    }
    setImeiList(prev => [...prev, val]);
    setImeiInput('');
  };

  const addFromAvailable = (imei) => {
    if (imeiList.includes(imei)) {
      showToast('Mã này đã được chọn!', 'warning');
      return;
    }
    setImeiList(prev => [...prev, imei]);
  };

  const removeImei = (code) => {
    setImeiList(prev => prev.filter(c => c !== code));
  };

  const handleSubmit = async () => {
    if (isMonthLocked) {
      showToast('Kỳ kho tháng này đã chốt sổ, không thể lập thêm phiếu!', 'error');
      return;
    }

    if (!selectedProduct) {
      showToast('Vui lòng chọn sản phẩm!', 'warning');
      return;
    }

    if (receiptType === 'NHAP_KHO' && !selectedSupplierId) {
      showToast('Phiếu nhập kho bắt buộc phải chọn nhà cung cấp!', 'warning');
      return;
    }

    // Xác định số lượng: nếu cần IMEI thì lấy theo danh sách IMEI đã nhập, nếu không thì lấy từ input số lượng
    const quantity = selectedProduct.requireImei ? imeiList.length : Math.max(1, Number(manualQty) || 1);

    if (selectedProduct.requireImei && imeiList.length === 0) {
      showToast(`Sản phẩm '${selectedProduct.name}' yêu cầu quét mã IMEI/Serial!`, 'warning');
      return;
    }

    if (!selectedProduct.requireImei && quantity < 1) {
      showToast('Số lượng phải lớn hơn 0!', 'warning');
      return;
    }

    if (receiptType === 'XUAT_KHO' && selectedProduct.stock < quantity) {
      showToast(`Tồn kho chỉ còn ${selectedProduct.stock}, không đủ để xuất ${quantity}!`, 'error');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        type: receiptType,
        supplierId: receiptType === 'NHAP_KHO' ? Number(selectedSupplierId) : null,
        note: note.trim() || (receiptType === 'NHAP_KHO' ? 'Lập phiếu nhập kho' : 'Lập phiếu xuất kho'),
        details: [
          {
            productId: selectedProduct.id,
            quantity: quantity,
            unitPrice: Number(unitPrice) || selectedProduct.importPrice || 0,
            imeiSerials: imeiList,
          }
        ]
      };

      const res = await receiptApi.create(payload);
      showToast(`Đã tạo thành công phiếu ${res.code} ở trạng thái 'Chờ duyệt'!`, 'success');
      setImeiList([]);
      setNote('');
      setManualQty(1);
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Lỗi tạo phiếu kho', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Header bar */}
      <div className="card-dark anim-fade-up" style={{ padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9' }}>
            Lập Phiếu Nhập / Xuất Kho &amp; Quản Lý Mã IMEI Thiết Bị
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="btn-primary"
            onClick={handleSubmit}
            disabled={submitting}
          >
            <Save size={14} /> {submitting ? 'Đang gửi Backend...' : 'Lưu & Gửi chờ phê duyệt'}
          </button>
        </div>
      </div>

      {/* Main Form Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>

        {/* Left column: Receipt Info & IMEI Scanner */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Type Selector */}
          <div className="card-dark anim-fade-up d-60" style={{ padding: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 12 }}>
              Loại phiếu thực hiện
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <button
                type="button"
                onClick={() => { setReceiptType('NHAP_KHO'); setImeiList([]); }}
                style={{
                  padding: '14px 16px', borderRadius: 12,
                  background: receiptType === 'NHAP_KHO' ? 'rgba(99,102,241,.18)' : 'rgba(255,255,255,.03)',
                  border: receiptType === 'NHAP_KHO' ? '2px solid #6366f1' : '1px solid rgba(255,255,255,.08)',
                  color: receiptType === 'NHAP_KHO' ? '#a5b4fc' : '#94a3b8',
                  fontWeight: 700, fontSize: 14, cursor: 'pointer', textAlign: 'center', transition: 'all .2s',
                }}
              >
                📥 PHIẾU NHẬP KHO (PNK)
              </button>
              <button
                type="button"
                onClick={() => { setReceiptType('XUAT_KHO'); setImeiList([]); }}
                style={{
                  padding: '14px 16px', borderRadius: 12,
                  background: receiptType === 'XUAT_KHO' ? 'rgba(16,185,129,.18)' : 'rgba(255,255,255,.03)',
                  border: receiptType === 'XUAT_KHO' ? '2px solid #10b981' : '1px solid rgba(255,255,255,.08)',
                  color: receiptType === 'XUAT_KHO' ? '#6ee7b7' : '#94a3b8',
                  fontWeight: 700, fontSize: 14, cursor: 'pointer', textAlign: 'center', transition: 'all .2s',
                }}
              >
                📤 PHIẾU XUẤT KHO (PXK)
              </button>
            </div>
          </div>

          {/* Form details */}
          <div className="card-dark anim-fade-up d-120" style={{ padding: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 16 }}>
              Thông tin chi tiết mặt hàng
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {/* Product */}
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
                  Chọn sản phẩm *
                </label>
                <select
                  className="select-dark"
                  style={{ width: '100%' }}
                  value={selectedProductId}
                  onChange={e => { setSelectedProductId(e.target.value); setImeiList([]); }}
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.sku} - {p.name} (Tồn: {p.stock})
                    </option>
                  ))}
                </select>
              </div>

              {/* Supplier if NHAP_KHO */}
              {receiptType === 'NHAP_KHO' ? (
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
                    Nhà cung cấp phân phối *
                  </label>
                  <select
                    className="select-dark"
                    style={{ width: '100%' }}
                    value={selectedSupplierId}
                    onChange={e => setSelectedSupplierId(e.target.value)}
                  >
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.code} - {s.name}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
                    Đơn giá xuất kho (₫)
                  </label>
                  <input
                    className="input-dark"
                    type="number"
                    value={unitPrice}
                    onChange={e => setUnitPrice(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div style={{ marginTop: 14 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
                Ghi chú phiếu kho
              </label>
              <input
                className="input-dark"
                placeholder="VD: Nhập lô hàng từ nhà phân phối theo PO-202610"
                value={note}
                onChange={e => setNote(e.target.value)}
              />
            </div>
          </div>

          {/* IMEI Scanner / Input Section - chỉ hiện nếu sản phẩm yêu cầu IMEI */}
          {selectedProduct?.requireImei ? (
          <div className="card-dark anim-fade-up d-180" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Scan size={16} color="#818cf8" /> Quét / Nhập mã Serial &amp; IMEI
                </div>
                <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                  {receiptType === 'NHAP_KHO'
                    ? 'Nhập mã IMEI cho thiết bị mới nhập vào kho'
                    : 'Chọn từ các mã IMEI đang tồn kho để xuất'}
                </div>
              </div>
              <span className="badge badge-info" style={{ fontSize: 12 }}>
                Đã thêm: {imeiList.length} thiết bị
              </span>
            </div>

            <form onSubmit={handleAddImei} style={{ display: 'flex', gap: 10 }}>
              <input
                className="input-dark"
                style={{ flex: 1, fontFamily: 'monospace', letterSpacing: '0.05em' }}
                placeholder="Nhập hoặc quét mã IMEI (VD: 358921102938401)..."
                value={imeiInput}
                onChange={e => setImeiInput(e.target.value)}
              />
              <button type="submit" className="btn-primary" style={{ flexShrink: 0 }}>
                <Plus size={14} /> Thêm IMEI
              </button>
            </form>

            {/* List of entered IMEIs */}
            <div style={{ marginTop: 16 }}>
              {imeiList.length === 0 ? (
                <div style={{ padding: '24px 0', textAlign: 'center', color: '#64748b', fontSize: 12.5, border: '1px dashed rgba(255,255,255,.08)', borderRadius: 10 }}>
                  Chưa có mã IMEI nào được thêm vào phiếu
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
                  {imeiList.map((code, idx) => (
                    <span
                      key={code}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: 'rgba(99,102,241,.12)', border: '1px solid rgba(99,102,241,.3)',
                        borderRadius: 8, padding: '5px 10px', fontSize: 12,
                        fontFamily: 'monospace', color: '#e2e8f0',
                      }}
                    >
                      <Tag size={12} color="#818cf8" />
                      #{idx + 1}: {code}
                      <button
                        type="button"
                        onClick={() => removeImei(code)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#fb7185', padding: 0, display: 'flex' }}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          ) : (
          <div className="card-dark anim-fade-up d-180" style={{ padding: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9', marginBottom: 6 }}>
              Số lượng nhập / xuất
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 14 }}>
              Sản phẩm này không cần theo dõi IMEI/Serial — nhập số lượng trực tiếp
            </div>
            <input
              className="input-dark"
              type="number"
              min={1}
              value={manualQty}
              onChange={e => setManualQty(e.target.value)}
              style={{ width: '100%', fontSize: 20, fontWeight: 700, textAlign: 'center' }}
            />
            {receiptType === 'XUAT_KHO' && selectedProduct && (
              <div style={{ marginTop: 8, fontSize: 12, color: '#64748b', textAlign: 'center' }}>
                Tồn kho hiện tại: <strong style={{ color: selectedProduct.stock < Number(manualQty) ? '#fb7185' : '#34d399' }}>{selectedProduct.stock}</strong>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Right column: In-stock helper & Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Product Quick Info */}
          <div className="card-dark anim-fade-up d-120" style={{ padding: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 12 }}>
              Thông tin mặt hàng đã chọn
            </div>

            {selectedProduct && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                <div style={{ fontWeight: 700, color: '#f1f5f9' }}>{selectedProduct.name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                  <span>SKU:</span>
                  <span style={{ fontFamily: 'monospace', color: '#818cf8', fontWeight: 600 }}>{selectedProduct.sku}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                  <span>Tồn kho hiện tại:</span>
                  <span style={{ fontWeight: 700, color: selectedProduct.stock <= 5 ? '#fb7185' : '#34d399' }}>
                    {selectedProduct.stock} cái
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                  <span>Yêu cầu IMEI:</span>
                  <span style={{ color: selectedProduct.requireImei ? '#34d399' : '#64748b' }}>
                    {selectedProduct.requireImei ? 'Bắt buộc' : 'Không'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Available IMEIs in stock (for Export) */}
          {receiptType === 'XUAT_KHO' && (
            <div className="card-dark anim-fade-up d-180" style={{ padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 8 }}>
                IMEI đang tồn kho ({availableImeis.length})
              </div>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 12 }}>
                Bấm vào mã để tự động đưa vào danh sách xuất:
              </div>

              {availableImeis.length === 0 ? (
                <div style={{ fontSize: 12, color: '#fb7185', textAlign: 'center', padding: '12px 0' }}>
                  Không có IMEI nào đang ở trạng thái tồn kho!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
                  {availableImeis.map(imei => {
                    const isSelected = imeiList.includes(imei);
                    return (
                      <button
                        key={imei}
                        type="button"
                        onClick={() => addFromAvailable(imei)}
                        disabled={isSelected}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '7px 10px', borderRadius: 8, fontSize: 11.5,
                          fontFamily: 'monospace',
                          background: isSelected ? 'rgba(34,197,94,.1)' : 'rgba(255,255,255,.04)',
                          border: isSelected ? '1px solid rgba(34,197,94,.3)' : '1px solid rgba(255,255,255,.08)',
                          color: isSelected ? '#4ade80' : '#cbd5e1',
                          cursor: isSelected ? 'default' : 'pointer',
                        }}
                      >
                        <span>{imei}</span>
                        {isSelected ? <Check size={12} /> : <Plus size={12} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
