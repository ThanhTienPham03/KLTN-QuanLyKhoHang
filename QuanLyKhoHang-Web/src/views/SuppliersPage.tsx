import React, { useState, FormEvent } from 'react';
import { Building2, Check, X, ShieldCheck, PhoneCall, Plus } from 'lucide-react';
import { Supplier } from '../types';
import PageBanner from '../components/PageBanner';

interface SuppliersPageProps {
  suppliers?: Supplier[];
  setSuppliers?: React.Dispatch<React.SetStateAction<Supplier[]>>;
  onAddSupplier?: (data: Partial<Supplier>) => Promise<boolean | any>;
  onUpdateSupplier?: (id: number | string, data: Partial<Supplier>) => Promise<boolean | any>;
  onDeleteSupplier?: (id: number | string) => Promise<any>;
  showAlert?: (msg: string) => void;
  isManager?: boolean;
}

export default function SuppliersPage({
  suppliers = [],
  setSuppliers,
  onAddSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
  showAlert,
}: SuppliersPageProps) {
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // State cho việc sửa nhanh trên dòng (inline edit)
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', phone: '', address: '' });

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      if (showAlert) showAlert('Vui lòng nhập tên nhà cung cấp!');
      return;
    }
    if (!cleanPhone) {
      if (showAlert) showAlert('Vui lòng nhập số điện thoại liên hệ!');
      return;
    }

    setIsSubmitting(true);
    try {
      if (onAddSupplier) {
        const success = await onAddSupplier({
          name: cleanName,
          phone: cleanPhone,
          address: address.trim() || 'Việt Nam',
        });
        if (success !== false) {
          setName('');
          setPhone('');
          setAddress('');
        }
      } else if (setSuppliers) {
        const newCode = `NCC-00${suppliers.length + 1}`;
        const newSup: Supplier = {
          id: newCode,
          code: newCode,
          name: cleanName,
          phone: cleanPhone,
          address: address.trim() || 'Việt Nam',
        };
        setSuppliers((prev) => [newSup, ...prev]);
        setName('');
        setPhone('');
        setAddress('');
        if (showAlert) showAlert(`Đã thêm nhà cung cấp: ${cleanName}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEdit = (sup: Supplier) => {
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
    if (!editForm.name.trim()) {
      if (showAlert) showAlert('Tên nhà cung cấp không được để trống!');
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

  const handleDelete = async (sup: Supplier) => {
    const sName = sup.name || sup.supplierName || '';
    if (!window.confirm(`Bạn có chắc chắn muốn xóa nhà cung cấp "${sName}" không?`)) {
      return;
    }
    if (onDeleteSupplier) {
      await onDeleteSupplier(sup.id);
    } else if (setSuppliers) {
      setSuppliers((prev) => prev.filter((s) => s.id !== sup.id));
      if (showAlert) showAlert(`Đã xóa nhà cung cấp ${sName}`);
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
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-800">Quản lý Nhà Cung Cấp</h2>
          </div>
        </div>

        {/* Form thêm nhà cung cấp inline */}
        <form
          onSubmit={handleFormSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên nhà cung cấp mới..."
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-blue-500 focus:bg-white transition"
          />
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Số điện thoại liên hệ..."
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-blue-500 focus:bg-white transition"
          />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Địa chỉ trụ sở / kho..."
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-blue-500 focus:bg-white transition"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-4 py-2 text-sm shadow-md shadow-blue-500/20 transition cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? 'Đang lưu...' : '+ Thêm Nhà Cung Cấp'}
          </button>
        </form>

        {/* Bảng danh sách nhà cung cấp */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="p-3 border-b border-slate-200">Mã NCC</th>
                <th className="p-3 border-b border-slate-200">Tên Nhà cung cấp</th>
                <th className="p-3 border-b border-slate-200">Số điện thoại</th>
                <th className="p-3 border-b border-slate-200">Địa chỉ</th>
                <th className="p-3 border-b border-slate-200 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {suppliers.map((sup) => {
                const isEditing = editingId === sup.id;
                return (
                  <tr key={String(sup.id)} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-mono font-semibold text-blue-600 whitespace-nowrap">
                      {sup.code || sup.supplierCode || String(sup.id)}
                    </td>

                    <td className="p-3 font-semibold text-slate-800">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          className="w-full bg-white border border-blue-400 rounded-lg px-2 py-1 text-xs outline-none"
                        />
                      ) : (
                        sup.name || sup.supplierName
                      )}
                    </td>

                    <td className="p-3 text-slate-600 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.phone}
                          onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                          className="w-full bg-white border border-blue-400 rounded-lg px-2 py-1 text-xs outline-none font-mono"
                        />
                      ) : (
                        sup.phone || '--'
                      )}
                    </td>

                    <td className="p-3 text-slate-600">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.address}
                          onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                          className="w-full bg-white border border-blue-400 rounded-lg px-2 py-1 text-xs outline-none"
                        />
                      ) : (
                        sup.address || '--'
                      )}
                    </td>

                    <td className="p-3 text-right space-x-2 whitespace-nowrap">
                      {isEditing ? (
                        <>
                          <button
                            onClick={() => handleSaveEdit(sup)}
                            className="inline-flex items-center text-emerald-600 hover:text-emerald-700 font-semibold text-xs cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5 mr-1" /> Lưu
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="inline-flex items-center text-slate-500 hover:text-slate-700 font-semibold text-xs cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5 mr-1" /> Hủy
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleStartEdit(sup)}
                            className="text-blue-600 hover:underline font-medium text-xs cursor-pointer"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => handleDelete(sup)}
                            className="text-rose-600 hover:underline font-medium text-xs cursor-pointer"
                          >
                            Xóa
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}

              {suppliers.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400 text-xs">
                    Hiện chưa có nhà cung cấp nào trong cơ sở dữ liệu.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
