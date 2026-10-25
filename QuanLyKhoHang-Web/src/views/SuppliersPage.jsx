import React from 'react';
import { Building2 } from 'lucide-react';

export default function SuppliersPage({
  suppliers,
  setSuppliers,
  newSupplierName,
  setNewSupplierName,
  newSupplierPhone,
  setNewSupplierPhone,
  onAddSupplier,
  onDeleteSupplier,
  showAlert
}) {
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-800">Quản lý Nhà Cung Cấp</h2>
          </div>
        </div>

        <form
          onSubmit={onAddSupplier}
          className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200"
        >
          <input
            type="text"
            value={newSupplierName}
            onChange={(e) => setNewSupplierName(e.target.value)}
            placeholder="Tên nhà cung cấp mới..."
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none"
          />
          <input
            type="text"
            value={newSupplierPhone}
            onChange={(e) => setNewSupplierPhone(e.target.value)}
            placeholder="Số điện thoại liên hệ..."
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none"
          />
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-4 py-2 text-sm">
            + Thêm Nhà Cung Cấp
          </button>
        </form>

        <table className="w-full text-left text-sm border-collapse">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="p-3">Mã NCC</th>
              <th className="p-3">Tên Nhà cung cấp</th>
              <th className="p-3">Số điện thoại</th>
              <th className="p-3">Địa chỉ</th>
              <th className="p-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {suppliers.map((sup) => (
              <tr key={sup.id}>
                <td className="p-3 font-mono font-semibold">{sup.id}</td>
                <td className="p-3 font-semibold text-slate-800">{sup.name}</td>
                <td className="p-3">{sup.phone}</td>
                <td className="p-3">{sup.address}</td>
                <td className="p-3 text-right space-x-2">
                  <button
                    onClick={() => showAlert(`Đã mở chỉnh sửa ${sup.name}`)}
                    className="text-blue-600 hover:underline font-medium text-xs"
                  >
                    Sửa
                  </button>
                  <button
                    onClick={() => {
                      if (onDeleteSupplier) {
                        onDeleteSupplier(sup.dbId || sup.id, sup.name);
                      } else {
                        setSuppliers(suppliers.filter((s) => s.id !== sup.id));
                        showAlert(`Đã xóa nhà cung cấp ${sup.name}`);
                      }
                    }}
                    className="text-rose-600 hover:underline font-medium text-xs cursor-pointer"
                  >
                    Xóa
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
