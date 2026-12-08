import { useState, FormEvent } from 'react';
import { useApp } from '../context/AppContext';
import { Product } from '../types';

export interface UseProductHandlersProps {
  showAlert: (msg: string) => void;
}

export interface ProductFormData {
  sku: string;
  name: string;
  category: string;
  supplierId: string;
  status: string;
  imeiRequired: boolean;
  price: number | string;
  salePrice: number | string;
}

export interface DeleteConfirmModalState {
  isOpen: boolean;
  product: Product | null;
  mode: 'stop_prompt' | 'direct_delete';
  isActionLoading: boolean;
}

/**
 * Hook tập trung toàn bộ state và logic liên quan đến sản phẩm:
 * - Mở / đóng modal thêm/sửa sản phẩm
 * - Tìm kiếm và lọc sản phẩm
 * - Gọi API tạo / cập nhật / đổi trạng thái sản phẩm
 * - Xóa sản phẩm khỏi CSDL nếu chưa phát sinh nhập/xuất kho
 */
export function useProductHandlers({ showAlert }: UseProductHandlersProps) {
  const {
    products,
    categories,
    suppliers,
    setProducts,
    createProduct,
    updateProduct,
    updateProductStatus,
    deleteProduct,
  } = useApp();

  // ─── Filter / Search ─────────────────────────────────────────────

  const [productSearch, setProductSearch] = useState<string>('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('ALL');
  const [productSupplierFilter, setProductSupplierFilter] = useState<string>('ALL');

  const filteredProducts = products.filter((p: Product) => {
    const nameStr = (p.name || p.productName || '').toLowerCase();
    const skuStr = (p.sku || p.productCode || '').toLowerCase();
    const supStr = (p.supplierName || '').toLowerCase();
    const searchLower = productSearch.toLowerCase();
    const matchSearch = nameStr.includes(searchLower) || skuStr.includes(searchLower) || supStr.includes(searchLower);
    const cat = p.category || p.categoryName || '';
    const matchCat = productCategoryFilter === 'ALL' || cat === productCategoryFilter;
    const matchSup =
      productSupplierFilter === 'ALL' ||
      (productSupplierFilter === 'UNASSIGNED'
        ? !p.supplierId && !p.supplierName
        : String(p.supplierId || '') === productSupplierFilter);
    return matchSearch && matchCat && matchSup;
  });

  // ─── Modal thêm/sửa sản phẩm ─────────────────────────────────────

  const [isProductModalOpen, setIsProductModalOpen] = useState<boolean>(false);
  const [editingProductSku, setEditingProductSku] = useState<string | null>(null);
  const [productFormError, setProductFormError] = useState<string>('');
  const [productForm, setProductForm] = useState<ProductFormData>({
    sku: '',
    name: '',
    category: '',
    supplierId: '',
    status: 'MOI',
    imeiRequired: true,
    price: '',
    salePrice: '',
  });

  const handleOpenAddProduct = () => {
    const defaultSupId = suppliers[0]?.dbId ?? suppliers[0]?.id ?? '';
    setEditingProductSku(null);
    setProductForm({
      sku: '',
      name: '',
      category: categories[0]?.categoryName || 'Điện thoại',
      supplierId: defaultSupId ? String(defaultSupId) : '',
      status: 'MOI',
      imeiRequired: true,
      price: '',
      salePrice: '',
    });
    setProductFormError('');
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (p: Product) => {
    setEditingProductSku(p.sku || p.productCode || '');
    setProductForm({
      sku: p.sku || p.productCode || '',
      name: p.name || p.productName || '',
      category: p.category || p.categoryName || categories[0]?.categoryName || 'Điện thoại',
      supplierId: p.supplierId != null ? String(p.supplierId) : '',
      status: p.rawStatus || (p.status === 'new' ? 'MOI' : p.status === 'active' ? 'DANG_BAN' : 'NGUNG_BAN'),
      imeiRequired: p.imeiRequired !== false,
      price: p.importPrice !== undefined ? p.importPrice : (p.price ?? ''),
      salePrice: (p as any).salePrice !== undefined ? (p as any).salePrice : '',
    });
    setProductFormError('');
    setIsProductModalOpen(true);
  };

  const handleCloseProductModal = () => {
    setIsProductModalOpen(false);
    setEditingProductSku(null);
    setProductFormError('');
  };

  const handleSaveProductForm = async (e: FormEvent) => {
    e.preventDefault();
    const cleanSku = (productForm.sku || '').trim().toUpperCase();
    const cleanName = (productForm.name || '').trim();

    if (!cleanSku) { setProductFormError('Vui lòng nhập mã sản phẩm!'); return; }
    if (!cleanName) { setProductFormError('Vui lòng nhập tên sản phẩm!'); return; }

    const selectedCat = categories.find(c => c.categoryName === productForm.category) || categories[0];
    const catId = selectedCat?.id || 1;
    const supId = productForm.supplierId ? Number(productForm.supplierId) : undefined;
    const selectedSup = supId
      ? suppliers.find(s => String(s.dbId ?? s.id) === String(supId))
      : undefined;
    const supName = selectedSup?.name || selectedSup?.supplierName || '';

    const importPrice = productForm.price !== '' ? Number(productForm.price) || 0 : 0;
    const salePrice = productForm.salePrice !== '' ? Number(productForm.salePrice) || 0 : undefined;

    try {
      if (!editingProductSku) {
        // Thêm mới
        if (!supId) {
          setProductFormError('Vui lòng chọn nhà cung cấp cho sản phẩm!');
          return;
        }
        if (products.some(p => (p.sku || p.productCode || '').toUpperCase() === cleanSku)) {
          setProductFormError(`Mã "${cleanSku}" đã tồn tại!`);
          return;
        }
        const res = await createProduct({
          sku: cleanSku,
          name: cleanName,
          categoryId: catId,
          supplierId: supId,
          requireImei: productForm.imeiRequired !== false,
          importPrice,
          salePrice,
          status: 'MOI',
          description: cleanName,
        });
        if (res) {
          setProducts(prev => [{
            id: res.id,
            sku: res.sku || cleanSku,
            name: res.name || cleanName,
            category: res.categoryName || productForm.category,
            categoryName: res.categoryName || productForm.category,
            supplierId: res.supplierId ?? supId,
            supplierName: res.supplierName || supName,
            imeiRequired: res.requireImei !== false,
            stock: 0,
            status: 'new',
            rawStatus: 'MOI',
            importPrice,
            salePrice,
            hasTransactions: false,
            canDelete: true,
          }, ...prev]);
        }
        showAlert(`Đã thêm sản phẩm mới: ${cleanSku} - ${cleanName}`);
      } else {
        // Cập nhật
        const currentProd = products.find(p => (p.sku || p.productCode) === editingProductSku);
        if (!currentProd) return;
        if (!supId) {
          setProductFormError('Vui lòng chọn nhà cung cấp cho sản phẩm!');
          return;
        }

        // Map display status → DB status
        let dbStatus = productForm.status;
        if (dbStatus === 'active') dbStatus = 'DANG_BAN';
        if (dbStatus === 'stopped') dbStatus = 'NGUNG_BAN';
        if (dbStatus === 'new') dbStatus = 'MOI';

        await updateProduct(currentProd.id || (currentProd as any).dbId, {
          sku: cleanSku,
          name: cleanName,
          categoryId: catId,
          supplierId: supId,
          requireImei: productForm.imeiRequired !== false,
          importPrice,
          salePrice,
          status: dbStatus || 'DANG_BAN',
          description: cleanName,
        });

        // Map DB status → display status
        const displayStatus = dbStatus === 'DANG_BAN' ? 'active' : dbStatus === 'NGUNG_BAN' ? 'stopped' : 'new';
        setProducts(prev =>
          prev.map(p =>
            (p.sku || p.productCode) === editingProductSku
              ? {
                  ...p,
                  name: cleanName,
                  category: productForm.category,
                  supplierId: supId,
                  supplierName: supName,
                  status: displayStatus,
                  rawStatus: dbStatus,
                  imeiRequired: productForm.imeiRequired,
                  importPrice,
                  salePrice,
                }
              : p
          )
        );
        showAlert(`Đã cập nhật sản phẩm: ${editingProductSku} - ${cleanName}`);
      }
      setIsProductModalOpen(false);
      setEditingProductSku(null);
    } catch (err: any) {
      setProductFormError(err?.message || 'Lỗi khi lưu sản phẩm');
    }
  };

  // ─── Modal xác nhận ngưng / xóa sản phẩm khỏi CSDL ────────────────

  const [deleteConfirmModal, setDeleteConfirmModal] = useState<DeleteConfirmModalState>({
    isOpen: false,
    product: null,
    mode: 'stop_prompt',
    isActionLoading: false,
  });

  const closeDeleteConfirmModal = () => {
    if (deleteConfirmModal.isActionLoading) return;
    setDeleteConfirmModal({
      isOpen: false,
      product: null,
      mode: 'stop_prompt',
      isActionLoading: false,
    });
  };

  // ─── Đổi trạng thái sản phẩm (hoặc gợi ý xóa nếu chưa có nhập/xuất) ─

  const toggleProductStatus = async (sku: string) => {
    const prod = products.find(p => (p.sku || p.productCode) === sku);
    if (!prod) return;

    const isActive = prod.status === 'active' || prod.rawStatus === 'DANG_BAN';
    const isNew = prod.status === 'new' || prod.rawStatus === 'MOI';

    // Nếu đang mở bán mà bấm NGƯNG BÁN:
    // Kiểm tra xem sản phẩm có phát sinh nhập kho / xuất kho hay chưa
    const canDeleteProduct = prod.canDelete ?? (!prod.hasTransactions && (prod.stock || 0) <= 0);

    if (isActive && canDeleteProduct) {
      // Chưa từng phát sinh nhập kho / xuất kho: Mở modal hỏi người dùng muốn xóa khỏi DB hay chỉ ngưng bán
      setDeleteConfirmModal({
        isOpen: true,
        product: prod,
        mode: 'stop_prompt',
        isActionLoading: false,
      });
      return;
    }

    // Các trường hợp khác: chuyển trạng thái bình thường
    const nextDbStatus = isActive ? 'NGUNG_BAN' : 'DANG_BAN';
    const nextDisplayStatus = isActive ? 'stopped' : 'active';
    const label = isNew ? 'Đã mở bán' : isActive ? 'Đã ngừng bán' : 'Đã mở bán lại';

    try {
      await updateProductStatus(prod.id || (prod as any).dbId, nextDbStatus);
      setProducts(prev =>
        prev.map(p =>
          (p.sku || p.productCode) === sku ? { ...p, status: nextDisplayStatus, rawStatus: nextDbStatus } : p
        )
      );
      showAlert(`${label}: ${sku}`);
    } catch (err: any) {
      showAlert(`Lỗi đổi trạng thái sản phẩm: ${err?.message || 'Có lỗi xảy ra'}`);
    }
  };

  // Bấm nút xóa trực tiếp (icon thùng rác)
  const promptDirectDelete = (prod: Product) => {
    setDeleteConfirmModal({
      isOpen: true,
      product: prod,
      mode: 'direct_delete',
      isActionLoading: false,
    });
  };

  // Xác nhận XÓA HẲN KHỎI DB
  const confirmDeleteProductFromDb = async () => {
    const prod = deleteConfirmModal.product;
    if (!prod) return;

    setDeleteConfirmModal(prev => ({ ...prev, isActionLoading: true }));
    const pSku = prod.sku || prod.productCode || '';
    const pName = prod.name || prod.productName || '';

    try {
      await deleteProduct(prod.id || (prod as any).dbId);
      setProducts(prev =>
        prev.filter(p => String(p.id) !== String(prod.id) && (p.sku || p.productCode) !== pSku)
      );
      showAlert(`Đã xóa hoàn toàn sản phẩm khỏi CSDL: ${pSku} - ${pName}`);
      setDeleteConfirmModal({
        isOpen: false,
        product: null,
        mode: 'stop_prompt',
        isActionLoading: false,
      });
    } catch (err: any) {
      showAlert(`Lỗi khi xóa sản phẩm: ${err?.message || 'Có lỗi xảy ra'}`);
      setDeleteConfirmModal(prev => ({ ...prev, isActionLoading: false }));
    }
  };

  // Xác nhận CHỈ NGỪNG BÁN (không xóa CSDL)
  const confirmStopProductOnly = async () => {
    const prod = deleteConfirmModal.product;
    if (!prod) return;

    setDeleteConfirmModal(prev => ({ ...prev, isActionLoading: true }));
    const pSku = prod.sku || prod.productCode || '';

    try {
      await updateProductStatus(prod.id || (prod as any).dbId, 'NGUNG_BAN');
      setProducts(prev =>
        prev.map(p =>
          (p.sku || p.productCode) === pSku ? { ...p, status: 'stopped', rawStatus: 'NGUNG_BAN' } : p
        )
      );
      showAlert(`Đã ngừng bán sản phẩm: ${pSku}`);
      setDeleteConfirmModal({
        isOpen: false,
        product: null,
        mode: 'stop_prompt',
        isActionLoading: false,
      });
    } catch (err: any) {
      showAlert(`Lỗi khi ngừng bán sản phẩm: ${err?.message || 'Có lỗi xảy ra'}`);
      setDeleteConfirmModal(prev => ({ ...prev, isActionLoading: false }));
    }
  };

  return {
    // Filter/search
    productSearch, setProductSearch,
    productCategoryFilter, setProductCategoryFilter,
    productSupplierFilter, setProductSupplierFilter,
    filteredProducts,
    // Modal thêm/sửa
    isProductModalOpen,
    editingProductSku,
    productForm, setProductForm,
    productFormError,
    handleOpenAddProduct,
    handleOpenEditProduct,
    handleCloseProductModal,
    handleSaveProductForm,
    // Status toggle & Delete
    toggleProductStatus,
    promptDirectDelete,
    deleteConfirmModal,
    closeDeleteConfirmModal,
    confirmDeleteProductFromDb,
    confirmStopProductOnly,
  };
}
