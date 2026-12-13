import React, { useState, useMemo } from 'react';
import { Plus, Pen, Search, AlertTriangle, Check, X, Cpu, Boxes, CheckCircle2, Trash2, Info, QrCode as QrIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useProductHandlers } from '../hooks/useProductHandlers';
import { Product } from '../types';
import PageBanner from './PageBanner';
import Pagination from './Pagination';
import QRCodeModal from './common/QRCodeModal';
import { CurrencyInput } from './common/CurrencyInput';

interface ProductsTabProps {
  showAlert: (msg: string) => void;
}

/**
 * Tab Danh mục Sản phẩm.
 * Chứa bảng sản phẩm, bộ lọc tìm kiếm và modal thêm/sửa, modal xác nhận ngưng/xóa sản phẩm.
 */
export default function ProductsTab({ showAlert }: ProductsTabProps) {
  const { categories, suppliers, isManager, products } = useApp();
  const {
    productSearch, setProductSearch,
    productCategoryFilter, setProductCategoryFilter,
    productSupplierFilter, setProductSupplierFilter,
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
    deleteConfirmModal,
    closeDeleteConfirmModal,
    confirmDeleteProductFromDb,
    confirmStopProductOnly,
  } = useProductHandlers({ showAlert });

  const activeCount = products.filter(p => p.status === 'active' || p.rawStatus === 'DANG_BAN').length;
  const outOfStockCount = products.filter(p => (p.stock || p.currentStock || 0) <= 0).length;
  const totalInventoryUnits = products.reduce((acc, p) => acc + (p.stock || p.currentStock || 0), 0);

  // ─── Phân trang (Pagination) ─────────────────────────────────────────
  const [productPage, setProductPage] = useState<number>(1);
  const [productPageSize, setProductPageSize] = useState<number>(10);
  const [qrModalData, setQrModalData] = useState<{
    isOpen: boolean;
    title: string;
    subtitle?: string;
    value: string;
    badgeText?: string;
    badgeColor?: 'emerald' | 'blue' | 'amber' | 'purple';
  } | null>(null);

  React.useEffect(() => {
    setProductPage(1);
  }, [productSearch, productCategoryFilter, productSupplierFilter]);

  // Sắp xếp: sản phẩm mới nhập / mới tạo luôn nằm ở đầu danh sách
  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      if (timeA !== timeB) return timeB - timeA;
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }, [filteredProducts]);

  const totalProductPages = Math.max(1, Math.ceil(sortedProducts.length / productPageSize));

  const paginatedProducts = useMemo(() => {
    const start = (productPage - 1) * productPageSize;
    return sortedProducts.slice(start, start + productPageSize);
  }, [sortedProducts, productPage, productPageSize]);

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
      {/* Hero Banner Chuyên Nghiệp */}
      <PageBanner
        badge="HÀNG HÓA & THIẾT BỊ • TECHWMS CATALOG"
        title="Danh Mục Sản Phẩm & Mã SKU"
        icon={Cpu}
        iconGradient="from-blue-600 via-indigo-600 to-blue-500"
        stats={[
          { label: 'Tổng SKU', value: `${products.length} mã`, icon: Cpu, color: 'blue' },
          { label: 'Tổng tồn thiết bị', value: `${totalInventoryUnits.toLocaleString('vi-VN')} máy`, icon: Boxes, color: 'emerald' },
          { label: 'Đang mở bán', value: `${activeCount} SKU`, icon: CheckCircle2, color: 'sky' },
          { label: 'Cảnh báo hết hàng', value: `${outOfStockCount} SKU`, icon: AlertTriangle, color: outOfStockCount > 0 ? 'rose' : 'slate' },
        ]}
        actions={
          isManager && (
            <button
              id="btn-add-product"
              onClick={handleOpenAddProduct}
              className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg shadow-blue-600/30 transition-all flex items-center space-x-2 cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm sản phẩm mới</span>
            </button>
          )
        }
      />

      {/* Bộ lọc */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            value={productSearch}
            onChange={e => setProductSearch(e.target.value)}
            placeholder="Tìm theo mã SKU, tên sản phẩm, NCC..."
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
        <select
          value={productSupplierFilter}
          onChange={e => setProductSupplierFilter(e.target.value)}
          className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 text-slate-700 font-medium outline-none focus:bg-white focus:border-blue-500"
        >
          <option value="ALL">Tất cả NCC ({suppliers.length})</option>
          <option value="UNASSIGNED">Chưa gán NCC</option>
          {suppliers.map(sup => (
            <option key={sup.dbId ?? sup.id} value={String(sup.dbId ?? sup.id)}>
              {sup.name || sup.supplierName}
            </option>
          ))}
        </select>
      </div>

      {/* Bảng sản phẩm */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-300 overflow-hidden">
        <div className="overflow-x-auto border-b border-slate-300">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-100/80 text-blue-700 uppercase text-xs font-bold border-b border-slate-300">
              <tr>
                <th className="px-4 py-3.5 w-12 text-center">STT</th>
                <th className="px-4 py-3.5">Mã</th>
                <th className="px-4 py-3.5">Tên sản phẩm</th>
                <th className="px-4 py-3.5">Nhóm hàng</th>
                <th className="px-4 py-3.5">Nhà cung cấp (NCC)</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5 text-center">Giá</th>
                <th className="px-4 py-3.5 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 text-slate-700 text-xs">
              {paginatedProducts.map((p, idx) => {
                const badge = getStatusBadge(p);
                const toggle = getToggleLabel(p);
                const isStopped = p.status === 'stopped' || p.rawStatus === 'NGUNG_BAN';
                const pSku = p.sku || p.productCode || '';

                return (
                  <tr
                    key={pSku}
                    className={`${idx % 2 === 1 ? 'bg-blue-100/70' : 'bg-white'} hover:bg-blue-200/50 transition-colors`}
                  >
                    <td className="px-4 py-3.5 text-center text-slate-400 font-mono font-medium">
                      {(productPage - 1) * productPageSize + idx + 1}
                    </td>
                    <td className={`px-4 py-3.5 font-mono font-bold text-sm whitespace-nowrap ${
                      p.status === 'new' ? 'text-indigo-600'
                      : p.status === 'active' ? 'text-blue-600'
                      : 'text-slate-400'
                    }`}>{pSku}</td>
                    <td className={`px-4 py-3.5 font-semibold ${isStopped ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                      {p.name || p.productName}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium border border-slate-200">
                        {p.category || p.categoryName}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {p.supplierName ? (
                        <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-medium border border-indigo-200">
                          {p.supplierName}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs italic">Chưa gán NCC</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 border px-3 py-1 rounded-full text-xs font-semibold ${badge.cls}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold whitespace-nowrap">
                      {formatPrice(p.importPrice || p.price) ? (
                        <span className="text-slate-800 text-sm font-bold font-mono">{formatPrice(p.importPrice || p.price)}</span>
                      ) : (
                        <span className="text-slate-400 text-xs italic">Chưa có</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => setQrModalData({
                          isOpen: true,
                          title: p.name || p.productName || pSku,
                          subtitle: `SKU: ${pSku} • Tồn kho: ${p.stock ?? 0} cái`,
                          value: `PRODUCT:${pSku}`,
                          badgeText: 'TEM MÃ QR SẢN PHẨM',
                          badgeColor: 'purple',
                        })}
                        title="Xem & In tem mã QR sản phẩm để quét bằng Mobile"
                        className="p-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg transition-colors inline-flex items-center cursor-pointer border border-purple-200"
                      >
                        <QrIcon className="w-3.5 h-3.5" />
                      </button>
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
                  <td colSpan={8} className="p-8 text-center text-slate-400 text-xs">
                    Không tìm thấy sản phẩm nào phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Thanh Phân Trang */}
        <Pagination
          currentPage={productPage}
          totalPages={totalProductPages}
          pageSize={productPageSize}
          totalItems={sortedProducts.length}
          onPageChange={setProductPage}
          onPageSizeChange={(newSize) => {
            setProductPageSize(newSize);
            setProductPage(1);
          }}
          pageSizeOptions={[10, 20, 50, 100]}
        />
      </div>

      {/* Modal xác nhận ngưng hoặc xóa sản phẩm khỏi CSDL khi bấm Ngừng bán */}
      {deleteConfirmModal.isOpen && deleteConfirmModal.product && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-start space-x-3.5 bg-slate-50/70">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-slate-900 text-base">
                  Ngừng bán sản phẩm
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sản phẩm chưa phát sinh nhập kho / xuất kho
                </p>
              </div>
              <button
                onClick={closeDeleteConfirmModal}
                disabled={deleteConfirmModal.isActionLoading}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nội dung thông báo */}
            <div className="p-5 space-y-4">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-xs font-mono font-bold text-blue-600">
                  {deleteConfirmModal.product.sku || deleteConfirmModal.product.productCode}
                </div>
                <div className="text-sm font-semibold text-slate-800 mt-0.5">
                  {deleteConfirmModal.product.name || deleteConfirmModal.product.productName}
                </div>
                <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                  <span>Nhóm: {deleteConfirmModal.product.category || deleteConfirmModal.product.categoryName}</span>
                  <span>•</span>
                  <span>Tồn kho: 0</span>
                </div>
              </div>

              <div className="p-3 bg-blue-50/70 border border-blue-200/60 rounded-xl text-xs text-blue-800 leading-relaxed flex items-start space-x-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
                <div>
                  Sản phẩm này <strong>chưa từng phát sinh nhập kho hay xuất kho</strong> (không có phiếu nhập, phiếu xuất hay tồn kho).
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Bạn có thể chọn <strong>Xoá khỏi cơ sở dữ liệu</strong> để dọn sạch hoàn toàn sản phẩm này, hoặc chọn <strong>Chỉ ngừng bán</strong>.
              </p>
            </div>

            {/* Footer các nút lựa chọn */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={closeDeleteConfirmModal}
                disabled={deleteConfirmModal.isActionLoading}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>

              <button
                type="button"
                onClick={confirmStopProductOnly}
                disabled={deleteConfirmModal.isActionLoading}
                className="px-3.5 py-2 text-xs font-semibold bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                Chỉ ngừng bán
              </button>

              <button
                type="button"
                onClick={confirmDeleteProductFromDb}
                disabled={deleteConfirmModal.isActionLoading}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-md shadow-rose-600/20 transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {deleteConfirmModal.isActionLoading
                    ? 'Đang xóa...'
                    : 'Xóa khỏi CSDL'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal thêm / sửa sản phẩm */}
      {isProductModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                  {editingProductSku ? <Pen className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    {editingProductSku ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm thiết bị'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingProductSku ? `Cập nhật thông tin cho SKU: ${editingProductSku}` : 'Nhập thông tin sản phẩm vào danh mục hệ thống'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseProductModal}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveProductForm} className="p-6 space-y-4">
              {productFormError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{productFormError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Mã SKU / Mã thiết bị *</label>
                  <input
                    type="text"
                    value={productForm.sku}
                    onChange={e => setProductForm({ ...productForm, sku: e.target.value })}
                    placeholder="VD: IP15PM-256-BLK"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nhóm hàng / Danh mục *</label>
                  <select
                    value={productForm.category}
                    onChange={e => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-700 font-medium cursor-pointer"
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.categoryName || (cat as any).name}>{cat.categoryName || (cat as any).name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Tên sản phẩm *</label>
                <input
                  type="text"
                  value={productForm.name}
                  onChange={e => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="VD: iPhone 15 Pro Max 256GB Black Titanium"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nhà cung cấp (NCC) *</label>
                <select
                  value={productForm.supplierId}
                  onChange={e => setProductForm({ ...productForm, supplierId: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-700 font-medium cursor-pointer"
                >
                  <option value="">-- Chọn nhà cung cấp --</option>
                  {suppliers.map(sup => (
                    <option key={sup.dbId ?? sup.id} value={String(sup.dbId ?? sup.id)}>
                      {sup.name || sup.supplierName} ({sup.code || sup.supplierCode || sup.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Giá dự kiến (VNĐ)</label>
                  <CurrencyInput
                    value={productForm.price}
                    allowEmpty
                    onValueChange={(raw) => setProductForm({ ...productForm, price: raw })}
                    placeholder="VD: 25.000.000"
                    className="w-full px-3 py-2.5 pr-8 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm font-mono font-semibold text-slate-800"
                  />
                </div>
                {editingProductSku && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Trạng thái bán</label>
                    <select
                      value={productForm.status}
                      onChange={e => setProductForm({ ...productForm, status: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-700 font-medium cursor-pointer"
                    >
                      <option value="MOI">Mới</option>
                      <option value="DANG_BAN">Đang bán</option>
                      <option value="NGUNG_BAN">Ngừng bán</option>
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

      {/* Modal hiển thị tem mã QR Sản Phẩm */}
      {qrModalData && (
        <QRCodeModal
          isOpen={qrModalData.isOpen}
          onClose={() => setQrModalData(null)}
          title={qrModalData.title}
          subtitle={qrModalData.subtitle}
          value={qrModalData.value}
          badgeText={qrModalData.badgeText}
          badgeColor={qrModalData.badgeColor}
          caption="Tem mã QR sản phẩm - Quét bằng Mobile App để kiểm tra chi tiết & tồn kho"
        />
      )}
    </div>
  );
}
