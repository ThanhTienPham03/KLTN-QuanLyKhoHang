import React, { useState } from 'react';
import { Plus, Pen, Search, X, Save, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { productApi } from '../api/productApi';

function formatVND(val) {
  if (!val) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
}

function AddEditModal({ product, categories, onClose, onSave }) {
  const [form, setForm] = useState({
    sku: product?.sku || '',
    name: product?.name || '',
    categoryId: product?.categoryId || categories[0]?.id || 1,
    requireImei: product ? product.requireImei : true,
    importPrice: product?.importPrice || '',
    description: product?.description || '',
    status: product?.status || 'DANG_BAN',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.sku.trim() || !form.name.trim()) return;
    onSave({
      ...form,
      importPrice: Number(form.importPrice) || 0,
      categoryId: Number(form.categoryId),
    });
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" style={{ maxWidth: 520 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f1f5f9' }}>
            {product ? 'Chỉnh sửa sản phẩm' : 'Thêm mới sản phẩm công nghệ'}
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
              Mã SKU *
            </label>
            <input
              className="input-dark"
              placeholder="VD: IPHONE-16-PM-256"
              value={form.sku}
              onChange={e => set('sku', e.target.value.toUpperCase())}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
              Tên sản phẩm *
            </label>
            <input
              className="input-dark"
              placeholder="VD: iPhone 16 Pro Max 256GB Titan Tự Nhiên"
              value={form.name}
              onChange={e => set('name', e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
                Danh mục
              </label>
              <select
                className="select-dark"
                style={{ width: '100%' }}
                value={form.categoryId}
                onChange={e => set('categoryId', e.target.value)}
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
                Giá nhập tiêu chuẩn (₫)
              </label>
              <input
                className="input-dark"
                type="number"
                placeholder="0"
                value={form.importPrice}
                onChange={e => set('importPrice', e.target.value)}
              />
            </div>
          </div>

          <div style={{
            background: 'rgba(99,102,241,.08)',
            border: '1px solid rgba(99,102,241,.2)',
            borderRadius: 10,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#f1f5f9' }}>Bắt buộc nhập mã Serial/IMEI</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Thiết bị công nghệ yêu cầu theo dõi từng số Serial khi nhập xuất kho</div>
            </div>
            <input
              type="checkbox"
              checked={form.requireImei}
              onChange={e => set('requireImei', e.target.checked)}
              style={{ width: 18, height: 18, cursor: 'pointer', accentColor: '#6366f1' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
              Mô tả chi tiết
            </label>
            <textarea
              className="input-dark"
              rows={3}
              placeholder="Ghi chú cấu hình, màu sắc, bảo hành..."
              value={form.description}
              onChange={e => set('description', e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button type="button" className="btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
              <Save size={14} /> Lưu sản phẩm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Products({ search }) {
  const { products, setProducts, categories, currentUser, refreshData, showToast } = useApp();
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const isManager = currentUser?.role === 'QUAN_LY_KHO';

  const handleSaveProduct = async (formData) => {
    try {
      if (editingProduct) {
        const updated = await productApi.update(editingProduct.id, formData);
        showToast(`Đã cập nhật sản phẩm: ${updated.name}`, 'success');
      } else {
        const created = await productApi.create(formData);
        showToast(`Đã thêm mới sản phẩm: ${created.name}`, 'success');
      }
      setModalOpen(false);
      setEditingProduct(null);
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Lỗi thao tác sản phẩm', 'error');
    }
  };

  const handleToggleStatus = async (p) => {
    if (!isManager) {
      showToast('Chỉ Quản lý kho mới có quyền đổi trạng thái sản phẩm!', 'warning');
      return;
    }
    const newStatus = p.status === 'DANG_BAN' ? 'NGUNG_BAN' : 'DANG_BAN';
    try {
      await productApi.updateStatus(p.id, newStatus);
      showToast(`Đã chuyển trạng thái ${p.name} sang ${newStatus === 'DANG_BAN' ? 'Đang bán' : 'Ngừng bán'}`);
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Lỗi đổi trạng thái', 'error');
    }
  };

  const filtered = products.filter(p => {
    const matchSearch = !search ||
      (p.name && p.name.toLowerCase().includes(search.toLowerCase())) ||
      (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()));

    const matchCat = selectedCat === 'ALL' ||
      (p.categoryName && p.categoryName.toLowerCase().includes(selectedCat.toLowerCase())) ||
      (p.categoryId && String(p.categoryId) === String(selectedCat));

    return matchSearch && matchCat;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Action Header */}
      <div className="card-dark anim-fade-up" style={{ padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center', background: 'rgba(99,102,241,.1)', border: '1px solid rgba(99,102,241,.2)', borderRadius: 8, padding: '4px 10px', fontSize: 11, fontWeight: 600, color: '#818cf8', marginBottom: 6 }}>
            Use Case: Quản lý danh mục &amp; Sản phẩm điện tử
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9' }}>
            Kho Thiết Bị Điện Tử &amp; Công Nghệ
          </div>
        </div>

        {isManager && (
          <button className="btn-primary" onClick={() => { setEditingProduct(null); setModalOpen(true); }}>
            <Plus size={15} /> Thêm sản phẩm mới
          </button>
        )}
      </div>

      {/* Category Pills */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
        <button
          onClick={() => setSelectedCat('ALL')}
          style={{
            padding: '7px 14px', borderRadius: 10, fontSize: 12.5, fontWeight: 600,
            background: selectedCat === 'ALL' ? '#6366f1' : 'rgba(255,255,255,.04)',
            border: selectedCat === 'ALL' ? '1px solid #6366f1' : '1px solid rgba(255,255,255,.08)',
            color: selectedCat === 'ALL' ? '#fff' : '#94a3b8',
            cursor: 'pointer', transition: 'all .2s',
          }}
        >
          Tất cả ({products.length})
        </button>

        {categories.map(c => (
          <button
            key={c.id}
            onClick={() => setSelectedCat(String(c.id))}
            style={{
              padding: '7px 14px', borderRadius: 10, fontSize: 12.5, fontWeight: 600,
              background: selectedCat === String(c.id) ? '#6366f1' : 'rgba(255,255,255,.04)',
              border: selectedCat === String(c.id) ? '1px solid #6366f1' : '1px solid rgba(255,255,255,.08)',
              color: selectedCat === String(c.id) ? '#fff' : '#94a3b8',
              cursor: 'pointer', transition: 'all .2s',
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Products Table */}
      <div className="card-dark anim-fade-up d-60" style={{ overflow: 'hidden' }}>
        <table className="table-dark">
          <thead>
            <tr>
              <th>Mã SKU</th>
              <th>Tên sản phẩm</th>
              <th>Danh mục</th>
              <th>Yêu cầu IMEI</th>
              <th style={{ textAlign: 'center' }}>Tồn kho</th>
              <th style={{ textAlign: 'right' }}>Giá nhập bình quân</th>
              <th style={{ textAlign: 'center' }}>Trạng thái</th>
              {isManager && <th style={{ textAlign: 'center' }}>Thao tác</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={isManager ? 8 : 7} style={{ textAlign: 'center', padding: '36px 0', color: '#64748b' }}>
                  Không tìm thấy sản phẩm nào phù hợp
                </td>
              </tr>
            ) : (
              filtered.map(p => {
                const isLow = (p.stock || 0) <= 5;
                const isActive = p.status === 'DANG_BAN';

                return (
                  <tr key={p.id || p.sku}>
                    <td>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#818cf8', fontSize: 12.5 }}>
                        {p.sku}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#f1f5f9', fontSize: 13.5 }}>{p.name}</div>
                      {p.description && (
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{p.description}</div>
                      )}
                    </td>
                    <td>
                      <span className="badge badge-info" style={{ fontSize: 11 }}>
                        {p.categoryName || 'Chung'}
                      </span>
                    </td>
                    <td>
                      {p.requireImei ? (
                        <span style={{ fontSize: 11.5, color: '#34d399', fontWeight: 600 }}>Có (Serial/IMEI)</span>
                      ) : (
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>Không</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        fontWeight: 800, fontSize: 14,
                        color: isLow ? '#fb7185' : '#34d399',
                        padding: '2px 8px', borderRadius: 6,
                        background: isLow ? 'rgba(244,63,94,.12)' : 'rgba(16,185,129,.12)',
                      }}>
                        {p.stock ?? 0}
                      </span>
                      {isLow && (
                        <div style={{ fontSize: 10, color: '#fb7185', marginTop: 2, fontWeight: 600 }}>
                          Sắp hết
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: '#e2e8f0' }}>
                      {formatVND(p.importPrice)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        onClick={() => handleToggleStatus(p)}
                        className={`badge ${isActive ? 'badge-success' : 'badge-danger'}`}
                        style={{ border: 'none', cursor: isManager ? 'pointer' : 'default', padding: '4px 10px' }}
                        title={isManager ? "Bấm để đổi trạng thái" : ""}
                      >
                        {isActive ? 'Đang bán' : 'Ngừng bán'}
                      </button>
                    </td>
                    {isManager && (
                      <td style={{ textAlign: 'center' }}>
                        <button
                          onClick={() => { setEditingProduct(p); setModalOpen(true); }}
                          style={{
                            background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.1)',
                            color: '#94a3b8', padding: '6px 10px', borderRadius: 8, cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5,
                          }}
                        >
                          <Pen size={12} /> Sửa
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <AddEditModal
          product={editingProduct}
          categories={categories}
          onClose={() => { setModalOpen(false); setEditingProduct(null); }}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}
