import React from 'react';
import { Plus, Pen, Search, AlertTriangle, Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useProductHandlers } from '../hooks/useProductHandlers';
import { Product } from '../types';

interface ProductsTabProps {
  showAlert: (msg: string) => void;
}

/**
 * Tab Danh mục Sản phẩm.
 * Chứa bảng sản phẩm, bộ lọc tìm kiếm và modal thêm/sửa.
 */
export default function ProductsTab({ showAlert }: ProductsTabProps) {
  const { categories, isManager } = useApp();
  const {
    productSearch, setProductSearch,
    productCategoryFilter, setProductCategoryFilter,
    filteredProducts,
    isProductModalOpen,
    editingProductSku,
    productForm, setProductForm,
    productFormError,
    handleOpenAddProduct,
    handleOpenEditProduct,
    handleCloseProductModal,
    handleSaveProductForm,
    toggleProductStatus,
  } = useProductHandlers({ showAlert });

  // Helper: mapping status → badge style
  const getStatusBadge = (p: Product) => {
    const isNew = p.status === 'new' || p.rawStatus === 'MOI';
    const isActive = p.status === 'active' || p.rawStatus === 'DANG_BAN';
    if (isNew) return { cls: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Mới', dot: 'bg-blue-600 animate-pulse' };
    if (isActive) return { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Đang bán', dot: 'bg-emerald-500' };
    return { cls: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Ngừng bán', dot: 'bg-rose-500' };
  };

  const getToggleLabel = (p: Product) => {
    if (p.status === 'new' || p.rawStatus === 'MOI') return { label: 'Mở bán', cls: 'bg-blue-50 hover:bg-blue-100 text-blue-700' };
    if (p.status === 'active' || p.rawStatus === 'DANG_BAN') return { label: 'Ngừng bán', cls: 'bg-amber-50 hover:bg-amber-100 text-amber-700' };
    return { label: 'Mở bán lại', cls: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700' };
  };

  const formatPrice = (price?: number | null) =>
    price
      ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Quản lý Danh mục Sản phẩm</h2>
        {isManager && (
          <button
            id="btn-add-product"
            onClick={handleOpenAddProduct}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-blue-600/20 transition-all flex items-center space-x-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm sản phẩm</span>
          </button>
        )}
      </div>

      {/* Bộ lọc */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            value={productSearch}
            onChange={e => setProductSearch(e.target.value)}
            placeholder="Tìm theo mã SKU, tên sản phẩm..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-blue-500 outline-none"
          />
        </div>
        <select
          value={productCategoryFilter}
          onChange={e => setProductCategoryFilter(e.target.value)}
          className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 text-slate-700 font-medium outline-none focus:bg-white focus:border-blue-500"
        >
          <option value="ALL">Tất cả nhóm hàng ({categories.length} nhóm)</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.categoryName || (cat as any).name}>{cat.categoryName || (cat as any).name}</option>
          ))}
        </select>
      </div>

      {/* Bảng sản phẩm */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm border-collapse">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
            <tr>
              <th className="p-4">Mã</th>
              <th className="p-4">Tên sản phẩm</th>
              <th className="p-4">Nhóm hàng</th>
              <th className="p-4">Trạng thái</th>
              <th className="p-4 text-right">Giá</th>
              <th className="p-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-700">
            {filteredProducts.map(p => {
              const badge = getStatusBadge(p);
              const toggle = getToggleLabel(p);
              const isStopped = p.status === 'stopped' || p.rawStatus === 'NGUNG_BAN';
              const pSku = p.sku || p.productCode || '';
              return (
                <tr key={pSku} className="hover:bg-slate-50/80 transition-colors">
                  <td className={`p-4 font-mono font-bold text-xs ${
                    p.status === 'new' ? 'text-indigo-600'
                    : p.status === 'active' ? 'text-blue-600'
                    : 'text-slate-400'
                  }`}>{pSku}</td>
                  <td className={`p-4 font-semibold ${isStopped ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                    {p.name || p.productName}
                  </td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium border border-slate-200">
                      {p.category || p.categoryName}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1.5 border px-3 py-1 rounded-full text-xs font-semibold ${badge.cls}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                      {badge.label}
                    </span>
                  </td>
                  <td className="p-4 text-right font-semibold">
                    {formatPrice(p.importPrice || p.price)
                      ? <span className="text-slate-900 font-bold">{formatPrice(p.importPrice || p.price)}</span>
                      : <span className="text-slate-400 text-xs italic">Chưa có giá</span>
                    }
                  </td>
                  <td className="p-4 text-right space-x-2">
                    {isManager ? (
                      <>
                        <button
                          onClick={() => handleOpenEditProduct(p)}
                          title="Chỉnh sửa sản phẩm"
                          className="p-2 bg-slate-100 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors inline-flex items-center cursor-pointer"
                        >
                          <Pen className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => toggleProductStatus(pSku)}
                          className={`px-3 py-1.5 rounded-lg font-medium text-xs cursor-pointer transition-colors ${toggle.cls}`}
                        >
                          {toggle.label}
                        </button>
                      </>
                    ) : (
                      <span className="text-slate-400 text-xs italic">Chỉ xem</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {filteredProducts.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                  Không tìm thấy sản phẩm nào phù hợp.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal thêm / sửa sản phẩm */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-blue-50/40">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  {editingProductSku ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingProductSku
                    ? `Cập nhật thông tin mã hàng ${editingProductSku}`
                    : 'Nhập mã, tên sản phẩm, chọn nhóm hàng và giá'}
                </p>
              </div>
              <button
                onClick={handleCloseProductModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveProductForm} className="p-6 space-y-4 overflow-y-auto">
              {productFormError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{productFormError}</span>
                </div>
              )}

              {/* Mã SKU */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Mã sản phẩm <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={productForm.sku}
                  disabled={!!editingProductSku}
                  onChange={e => setProductForm({ ...productForm, sku: e.target.value.toUpperCase().replace(/\s+/g, '-') })}
                  placeholder="Ví dụ: SP-IP16-128-BLK"
                  className={`w-full px-3.5 py-2.5 rounded-xl border font-mono text-sm uppercase transition-all ${
                    editingProductSku
                      ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-slate-800'
                  }`}
                />
              </div>

              {/* Tên sản phẩm */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Tên sản phẩm <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={productForm.name}
                  onChange={e => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="Ví dụ: iPhone 16 Pro Max 256GB"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm text-slate-800 transition-all font-medium"
                />
              </div>

              {/* Nhóm hàng, Giá, [Trạng thái nếu sửa] */}
              <div className={`grid gap-3 ${editingProductSku ? 'grid-cols-3' : 'grid-cols-2'}`}>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Nhóm hàng <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={productForm.category}
                    onChange={e => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-700 font-medium cursor-pointer"
                  >
                    {categories.length > 0
                      ? categories.map(cat => <option key={cat.id} value={cat.categoryName || (cat as any).name}>{cat.categoryName || (cat as any).name}</option>)
                      : <option value="Điện thoại">Điện thoại</option>
                    }
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Giá (₫)</label>
                  <input
                    type="number"
                    value={productForm.price}
                    onChange={e => setProductForm({ ...productForm, price: e.target.value })}
                    placeholder="0 ₫"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm transition-all font-medium"
                  />
                </div>
                {editingProductSku && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Trạng thái <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={productForm.status}
                      onChange={e => setProductForm({ ...productForm, status: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-700 font-medium cursor-pointer"
                    >
                      <option value="MOI">✨ Mới</option>
                      <option value="DANG_BAN">🟢 Đang bán</option>
                      <option value="NGUNG_BAN">🔴 Ngừng bán</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Quản lý IMEI (chỉ hiện khi sửa) */}
              {editingProductSku && (
                <label className="flex items-center space-x-3 p-3 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-100/70 transition-colors">
                  <input
                    type="checkbox"
                    checked={productForm.imeiRequired}
                    onChange={e => setProductForm({ ...productForm, imeiRequired: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-slate-800 block">Quản lý theo mã IMEI / Serial</span>
                    <span className="text-slate-500">Bắt buộc nạp và kiểm tra từng số IMEI khi nhập - xuất kho</span>
                  </div>
                </label>
              )}

              {/* Ghi chú quy trình (chỉ khi thêm mới) */}
              {!editingProductSku && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 leading-relaxed">
                  💡 <span className="font-semibold">Quy trình:</span> Sản phẩm mới tạo sẽ ở trạng thái <strong>Mới</strong> với tồn kho = 0. Bạn có thể bấm <strong>Mở bán</strong> trong bảng thao tác bất cứ lúc nào.
                </div>
              )}

              {/* Nút hành động */}
              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseProductModal}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-600/20 transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingProductSku ? 'Lưu thay đổi' : 'Thêm sản phẩm mới'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
