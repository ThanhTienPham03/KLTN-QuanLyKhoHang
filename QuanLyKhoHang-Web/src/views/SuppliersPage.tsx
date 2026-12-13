import React, { useState, useMemo, FormEvent } from 'react';
import {
  Building2,
  Check,
  X,
  ShieldCheck,
  PhoneCall,
  Plus,
  Search,
  MapPin,
  Mail,
  RotateCcw,
  Hash,
  Filter,
  Pencil,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { Supplier } from '../types';
import PageBanner from '../components/PageBanner';

interface SuppliersPageProps {
  suppliers?: Supplier[];
  setSuppliers?: React.Dispatch<React.SetStateAction<Supplier[]>>;
  onAddSupplier?: (data: Partial<Supplier>) => Promise<boolean | any>;
  onUpdateSupplier?: (id: number | string, data: Partial<Supplier>) => Promise<boolean | any>;
  onDeleteSupplier?: (id: number | string, name?: string) => Promise<any>;
  showAlert?: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
  isManager?: boolean;
}

export default function SuppliersPage({
  suppliers = [],
  setSuppliers,
  onAddSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
  showAlert,
  isManager = false,
}: SuppliersPageProps) {
  // State tìm kiếm & lọc
  const [searchKeyword, setSearchKeyword] = useState<string>('');

  // State mở Form Modal Thêm Nhà Cung Cấp
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [addForm, setAddForm] = useState({
    name: '',
    phone: '',
    address: '',
    email: '',
    taxCode: '',
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // State cho việc sửa nhanh trên dòng (inline edit)
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', phone: '', address: '' });

  // State xác nhận xóa nhà cung cấp (modal thay cho window.confirm)
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Lọc danh sách theo điều kiện tìm kiếm
  const filteredSuppliers = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase();
    if (!kw) return suppliers;

    return suppliers.filter((sup) => {
      const sName = (sup.name || sup.supplierName || '').toLowerCase();
      const sCode = (sup.code || sup.supplierCode || '').toLowerCase();
      const sEmail = (sup.email || '').toLowerCase();
      const sPhone = (sup.phone || '').toLowerCase();
      const sAddress = (sup.address || '').toLowerCase();

      return (
        sName.includes(kw) ||
        sCode.includes(kw) ||
        sEmail.includes(kw) ||
        sPhone.includes(kw) ||
        sAddress.includes(kw)
      );
    });
  }, [suppliers, searchKeyword]);

  const hasActiveFilter = Boolean(searchKeyword.trim());

  const handleResetFilters = () => {
    setSearchKeyword('');
  };

  const handleOpenAddModal = () => {
    if (!isManager) {
      if (showAlert) showAlert('Chỉ Quản lý kho mới có quyền thêm nhà cung cấp!', 'warning');
      return;
    }
    setAddForm({
      name: '',
      phone: '',
      address: '',
      email: '',
      taxCode: '',
    });
    setIsAddModalOpen(true);
  };

  const handleCloseAddModal = () => {
    if (isSubmitting) return;
    setIsAddModalOpen(false);
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isManager) {
      if (showAlert) showAlert('Chỉ Quản lý kho mới có quyền thêm nhà cung cấp!', 'warning');
      return;
    }
    const cleanName = addForm.name.trim();
    const cleanPhone = addForm.phone.trim();
    const cleanAddress = addForm.address.trim();
    const cleanEmail = addForm.email.trim();
    const cleanTaxCode = addForm.taxCode.trim();

    if (!cleanName) {
      if (showAlert) showAlert('Vui lòng nhập tên nhà cung cấp!', 'warning');
      return;
    }
    if (!cleanPhone) {
      if (showAlert) showAlert('Vui lòng nhập số điện thoại liên hệ!', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      if (onAddSupplier) {
        const payload: Partial<Supplier> = {
          name: cleanName,
          phone: cleanPhone,
          address: cleanAddress || 'Việt Nam',
        };
        if (cleanEmail) payload.email = cleanEmail;
        if (cleanTaxCode) payload.taxCode = cleanTaxCode;

        const success = await onAddSupplier(payload);
        if (success !== false) {
          handleCloseAddModal();
        }
      } else if (setSuppliers) {
        const newCode = `NCC-00${suppliers.length + 1}`;
        const newSup: Supplier = {
          id: newCode,
          code: newCode,
          name: cleanName,
          phone: cleanPhone,
          address: cleanAddress || 'Việt Nam',
          email: cleanEmail || undefined,
          taxCode: cleanTaxCode || undefined,
        };
        setSuppliers((prev) => [newSup, ...prev]);
        handleCloseAddModal();
        if (showAlert) showAlert(`Đã thêm nhà cung cấp: ${cleanName}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEdit = (sup: Supplier) => {
    if (!isManager) {
      if (showAlert) showAlert('Chỉ Quản lý kho mới có quyền chỉnh sửa nhà cung cấp!', 'warning');
      return;
    }
    setEditingId(sup.id);
    setEditForm({
      name: sup.name || sup.supplierName || '',
      phone: sup.phone || '',
      address: sup.address || '',
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const handleSaveEdit = async (sup: Supplier) => {
    if (!isManager) {
      if (showAlert) showAlert('Chỉ Quản lý kho mới có quyền chỉnh sửa nhà cung cấp!', 'warning');
      return;
    }
    if (!editForm.name.trim()) {
      if (showAlert) showAlert('Tên nhà cung cấp không được để trống!', 'warning');
      return;
    }
    if (!editForm.phone.trim()) {
      if (showAlert) showAlert('Số điện thoại liên hệ không được để trống!', 'warning');
      return;
    }

    if (onUpdateSupplier) {
      await onUpdateSupplier(sup.id, editForm);
    } else if (setSuppliers) {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === sup.id ? { ...s, ...editForm } : s))
      );
      if (showAlert) showAlert(`Đã cập nhật nhà cung cấp: ${editForm.name}`);
    }
    setEditingId(null);
  };

  const handleDelete = (sup: Supplier) => {
    if (!isManager) {
      if (showAlert) showAlert('Chỉ Quản lý kho mới có quyền xóa nhà cung cấp!', 'warning');
      return;
    }
    setDeleteTarget(sup);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    const sName = deleteTarget.name || deleteTarget.supplierName || '';
    setIsDeleting(true);
    try {
      if (onDeleteSupplier) {
        await onDeleteSupplier(deleteTarget.dbId ?? deleteTarget.id, sName);
      } else if (setSuppliers) {
        setSuppliers((prev) => prev.filter((s) => s.id !== deleteTarget.id));
        if (showAlert) showAlert(`Đã xóa nhà cung cấp "${sName}".`);
      }
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner Chuyên Nghiệp */}
      <PageBanner
        badge="DANH BẠ ĐỐI TÁC • CHUỖI CUNG ỨNG"
        badgeDotColor="bg-sky-400"
        title="Quản Lý Đối Tác Nhà Cung Cấp"
        icon={Building2}
        iconGradient="from-sky-600 via-blue-600 to-indigo-600"
        stats={[
          { label: 'Tổng đối tác NCC', value: `${suppliers.length} đơn vị`, icon: Building2, color: 'sky' },
          { label: 'Chứng nhận chính hãng', value: '100% Đạt chuẩn', icon: ShieldCheck, color: 'emerald' },
        ]}
      />

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        {/* Header với tiêu đề và nút Thêm */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4">
          <div className="flex items-center space-x-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="text-xl font-bold text-blue-700">Quản lý Nhà Cung Cấp</h2>
              <p className="text-xs text-slate-500">
                Tìm kiếm, tra cứu và quản lý thông tin các đối tác cung cấp thiết bị
              </p>
            </div>
          </div>
          {isManager ? (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-4 py-2.5 text-sm shadow-md shadow-blue-500/20 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm Nhà Cung Cấp</span>
            </button>
          ) : (
            <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              Chỉ xem (Nhân viên)
            </span>
          )}
        </div>

        {/* Thanh tìm kiếm NCC */}
        <div className="mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Tìm theo tên, mã NCC, số điện thoại, email hoặc địa chỉ..."
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-9 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition"
            />
            {searchKeyword && (
              <button
                type="button"
                onClick={() => setSearchKeyword('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full cursor-pointer"
                title="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Thông tin số lượng kết quả */}
        <div className="flex items-center justify-between text-xs text-slate-500 mb-3 px-1">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>
              Hiển thị <strong className="text-slate-800">{filteredSuppliers.length}</strong> / {suppliers.length} nhà cung cấp
            </span>
          </div>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-rose-600 hover:text-rose-700 hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>

        {/* Bảng danh sách nhà cung cấp */}
        <div className="overflow-x-auto rounded-xl border border-slate-300">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-100/80 text-blue-700 text-xs uppercase font-bold">
              <tr>
                <th className="px-4 py-3.5 w-12 text-center border-b border-slate-300">STT</th>
                <th className="px-4 py-3.5 border-b border-slate-300">Mã NCC</th>
                <th className="px-4 py-3.5 border-b border-slate-300">Tên Nhà cung cấp</th>
                <th className="px-4 py-3.5 border-b border-slate-300">Số điện thoại</th>
                <th className="px-4 py-3.5 border-b border-slate-300">Địa chỉ</th>
                <th className="px-4 py-3.5 border-b border-slate-300 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 text-xs">
              {filteredSuppliers.map((sup, idx) => {
                const isEditing = editingId === sup.id;
                return (
                  <tr
                    key={String(sup.id)}
                    className={`${idx % 2 === 1 ? 'bg-blue-100/70' : 'bg-white'} hover:bg-blue-200/50 transition-colors`}
                  >
                    <td className="px-4 py-3.5 text-center text-slate-400 font-mono font-medium">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-sm text-blue-600 whitespace-nowrap">
                      {sup.code || sup.supplierCode || String(sup.id)}
                    </td>

                    <td className="px-4 py-3.5 font-semibold text-slate-800">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          className="w-full bg-white border border-blue-400 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                        />
                      ) : (
                        <div>
                          <div>{sup.name || sup.supplierName}</div>
                          {sup.email && (
                            <div className="text-[11px] text-slate-400 font-normal mt-0.5">{sup.email}</div>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.phone}
                          onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                          className="w-full bg-white border border-blue-400 rounded-lg px-2.5 py-1.5 text-xs outline-none font-mono"
                        />
                      ) : (
                        sup.phone || '--'
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-slate-600">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.address}
                          onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                          className="w-full bg-white border border-blue-400 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                        />
                      ) : (
                        sup.address || '--'
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {isManager ? (
                        <div className="inline-flex items-center justify-end space-x-1.5">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(sup)}
                                title="Lưu thay đổi"
                                className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200 rounded-lg transition-colors inline-flex items-center cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                title="Hủy chỉnh sửa"
                                className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 rounded-lg transition-colors inline-flex items-center cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleStartEdit(sup)}
                                title="Sửa nhà cung cấp"
                                className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 rounded-lg transition-colors inline-flex items-center cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(sup)}
                                title="Xóa nhà cung cấp"
                                className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg transition-colors inline-flex items-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Chỉ xem</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredSuppliers.length === 0 && suppliers.length > 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500 text-xs">
                    <p className="font-medium text-slate-600 mb-1">
                      Không tìm thấy nhà cung cấp nào khớp với điều kiện tìm kiếm.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-blue-600 hover:underline font-semibold mt-1 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Đặt lại bộ lọc
                    </button>
                  </td>
                </tr>
              )}

              {suppliers.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                    Hiện chưa có nhà cung cấp nào trong cơ sở dữ liệu.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form Thêm Nhà Cung Cấp Mới */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-scale-up">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/60">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Thêm Nhà Cung Cấp Mới</h3>
                  <p className="text-xs text-slate-500">
                    Nhập thông tin chi tiết nhà cung cấp đối tác vào hệ thống
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseAddModal}
                disabled={isSubmitting}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleFormSubmit}>
              <div className="p-5 space-y-4 text-xs">
                {/* Tên nhà cung cấp */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Tên nhà cung cấp <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={addForm.name}
                      onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                      placeholder="VD: Apple Authorized Distributor Vietnam"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition text-slate-800"
                    />
                  </div>
                </div>

                {/* SĐT & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Số điện thoại <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <PhoneCall className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={addForm.phone}
                        onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                        placeholder="VD: 028.3822.9999"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition text-slate-800 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Email liên hệ
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="email"
                        value={addForm.email}
                        onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                        placeholder="VD: contact@apple-dist.vn"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition text-slate-800"
                      />
                    </div>
                  </div>
                </div>

                {/* Mã số thuế */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Mã số thuế doanh nghiệp
                  </label>
                  <div className="relative">
                    <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={addForm.taxCode}
                      onChange={(e) => setAddForm({ ...addForm, taxCode: e.target.value })}
                      placeholder="VD: 0312345678"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition text-slate-800 font-mono"
                    />
                  </div>
                </div>

                {/* Địa chỉ trụ sở / kho */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Địa chỉ trụ sở / kho bãi
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <textarea
                      rows={2}
                      value={addForm.address}
                      onChange={(e) => setAddForm({ ...addForm, address: e.target.value })}
                      placeholder="VD: Tòa nhà Landmark 81, P. 22, Q. Bình Thạnh, TP. Hồ Chí Minh"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition text-slate-800 resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2.5 p-4 border-t border-slate-100 bg-slate-50/60">
                <button
                  type="button"
                  onClick={handleCloseAddModal}
                  disabled={isSubmitting}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isSubmitting ? 'Đang lưu...' : 'Thêm Nhà Cung Cấp'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác Nhận Xóa Nhà Cung Cấp */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-start space-x-3.5 bg-slate-50/70">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-slate-900 text-base">Xác nhận xóa nhà cung cấp</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Thao tác sẽ gỡ nhà cung cấp khỏi danh sách đối tác đang hoạt động
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isDeleting && setDeleteTarget(null)}
                disabled={isDeleting}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-xs font-mono font-bold text-blue-600">
                  {deleteTarget.code || deleteTarget.supplierCode || `NCC-${deleteTarget.id}`}
                </div>
                <div className="text-sm font-semibold text-slate-800 mt-0.5">
                  {deleteTarget.name || deleteTarget.supplierName}
                </div>
                {(deleteTarget.phone || deleteTarget.address) && (
                  <div className="text-xs text-slate-500 mt-1 space-y-0.5">
                    {deleteTarget.phone && <div>SĐT: {deleteTarget.phone}</div>}
                    {deleteTarget.address && <div className="line-clamp-1">{deleteTarget.address}</div>}
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Bạn có chắc chắn muốn xóa nhà cung cấp{' '}
                <strong>{deleteTarget.name || deleteTarget.supplierName}</strong> không?
              </p>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-md shadow-rose-600/20 transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'Đang xóa...' : 'Xác nhận xóa'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
