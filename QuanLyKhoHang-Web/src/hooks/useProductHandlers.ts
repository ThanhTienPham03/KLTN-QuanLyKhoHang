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
  status: string;
  imeiRequired: boolean;
  price: number | string;
}

/**
 * Hook tập trung toàn bộ state và logic liên quan đến sản phẩm:
 * - Mở / đóng modal thêm/sửa sản phẩm
 * - Tìm kiếm và lọc sản phẩm
 * - Gọi API tạo / cập nhật / đổi trạng thái sản phẩm
 */
export function useProductHandlers({ showAlert }: UseProductHandlersProps) {
  const {
    products,
    categories,
    setProducts,
    createProduct,
    updateProduct,
    updateProductStatus,
  } = useApp();

  // ─── Filter / Search ─────────────────────────────────────────────

  const [productSearch, setProductSearch] = useState<string>('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('ALL');

  const filteredProducts = products.filter((p: Product) => {
    const nameStr = (p.name || p.productName || '').toLowerCase();
    const skuStr = (p.sku || p.productCode || '').toLowerCase();
    const searchLower = productSearch.toLowerCase();
    const matchSearch = nameStr.includes(searchLower) || skuStr.includes(searchLower);
    const cat = p.category || p.categoryName || '';
    const matchCat = productCategoryFilter === 'ALL' || cat === productCategoryFilter;
    return matchSearch && matchCat;
  });

  // ─── Modal thêm/sửa sản phẩm ─────────────────────────────────────

  const [isProductModalOpen, setIsProductModalOpen] = useState<boolean>(false);
  const [editingProductSku, setEditingProductSku] = useState<string | null>(null);
  const [productFormError, setProductFormError] = useState<string>('');
  const [productForm, setProductForm] = useState<ProductFormData>({
    sku: '',
    name: '',
    category: '',
    status: 'MOI',
    imeiRequired: true,
    price: '',
  });

  const handleOpenAddProduct = () => {
    setEditingProductSku(null);
    setProductForm({
      sku: '',
      name: '',
      category: categories[0]?.categoryName || 'Điện thoại',
      status: 'MOI',
      imeiRequired: true,
      price: '',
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
      status: p.rawStatus || (p.status === 'new' ? 'MOI' : p.status === 'active' ? 'DANG_BAN' : 'NGUNG_BAN'),
      imeiRequired: p.imeiRequired !== false,
      price: p.importPrice !== undefined ? p.importPrice : (p.price ?? ''),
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

    const importPrice = productForm.price !== '' ? Number(productForm.price) || 0 : 0;

    try {
      if (!editingProductSku) {
        // Thêm mới
        if (products.some(p => (p.sku || p.productCode || '').toUpperCase() === cleanSku)) {
          setProductFormError(`Mã "${cleanSku}" đã tồn tại!`);
          return;
        }
        const res = await createProduct({
          sku: cleanSku,
          name: cleanName,
          categoryId: catId,
          requireImei: productForm.imeiRequired !== false,
          importPrice,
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
            imeiRequired: res.requireImei !== false,
            stock: 0,
            status: 'new',
            rawStatus: 'MOI',
            importPrice,
          }, ...prev]);
        }
        showAlert(`Đã thêm sản phẩm mới: ${cleanSku} - ${cleanName}`);
      } else {
        // Cập nhật
        const currentProd = products.find(p => (p.sku || p.productCode) === editingProductSku);
        if (!currentProd) return;

        // Map display status → DB status
        let dbStatus = productForm.status;
        if (dbStatus === 'active') dbStatus = 'DANG_BAN';
        if (dbStatus === 'stopped') dbStatus = 'NGUNG_BAN';
        if (dbStatus === 'new') dbStatus = 'MOI';

        await updateProduct(currentProd.id || (currentProd as any).dbId, {
          sku: cleanSku,
          name: cleanName,
          categoryId: catId,
          requireImei: productForm.imeiRequired !== false,
          importPrice,
          status: dbStatus || 'DANG_BAN',
          description: cleanName,
        });

        // Map DB status → display status
        const displayStatus = dbStatus === 'DANG_BAN' ? 'active' : dbStatus === 'NGUNG_BAN' ? 'stopped' : 'new';
        setProducts(prev =>
          prev.map(p =>
            (p.sku || p.productCode) === editingProductSku
              ? { ...p, name: cleanName, category: productForm.category, status: displayStatus, rawStatus: dbStatus, imeiRequired: productForm.imeiRequired, importPrice }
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

  // ─── Đổi trạng thái sản phẩm ─────────────────────────────────────

  const toggleProductStatus = async (sku: string) => {
    const prod = products.find(p => (p.sku || p.productCode) === sku);
    if (!prod) return;

    const isActive = prod.status === 'active' || prod.rawStatus === 'DANG_BAN';
    const isNew = prod.status === 'new' || prod.rawStatus === 'MOI';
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

  return {
    // Filter/search
    productSearch, setProductSearch,
    productCategoryFilter, setProductCategoryFilter,
    filteredProducts,
    // Modal
    isProductModalOpen,
    editingProductSku,
    productForm, setProductForm,
    productFormError,
    handleOpenAddProduct,
    handleOpenEditProduct,
    handleCloseProductModal,
    handleSaveProductForm,
    // Status toggle
    toggleProductStatus,
  };
}
