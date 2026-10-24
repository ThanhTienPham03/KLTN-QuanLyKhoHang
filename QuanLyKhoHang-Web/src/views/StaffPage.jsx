import React from 'react';
import { ShieldAlert, ArrowLeftRight, Lock } from 'lucide-react';

export default function StaffPage({
  staffList,
  setStaffList,
  onToggleStaff,
  showAlert,
  isManager = true,
  currentUser,
  onSwitchRole,
  onGoHome
}) {
  if (!isManager) {
    return (
      <div className="bg-white rounded-2xl p-10 max-w-xl mx-auto mt-8 shadow-sm border border-slate-200 text-center space-y-4">
        <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto border border-amber-200">
          <Lock className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-slate-800">Giới hạn quyền quản trị</h3>
          <p className="text-xs text-amber-600 font-semibold mt-1">Yêu cầu quyền: Quản lý kho</p>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Bạn đang đăng nhập với tài khoản <b>{currentUser?.name}</b> (Vai trò: <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">{currentUser?.role}</span>).
          Trang <b>Quản lý Tài khoản &amp; Phân quyền</b> chỉ dành riêng cho <b>Quản lý kho</b> để bảo mật tài khoản và hệ thống.
        </p>
        <div className="pt-3 flex flex-col sm:flex-row justify-center gap-3">
          <button
            onClick={onGoHome}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
          >
            Về trang Tổng quan (Dashboard)
          </button>
          <button
            onClick={onSwitchRole}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Chuyển sang Quản lý kho</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Quản lý Tài khoản &amp; Phân quyền</h2>
          <p className="text-sm text-slate-500 mt-0.5">Tạo, khóa/mở tài khoản và cấp quyền cho nhân viên kho.</p>
        </div>
        <button
          onClick={() => {
            const newId = staffList.length + 1;
            setStaffList([
              ...staffList,
              {
                id: newId,
                name: `Nhân viên Kho Mới #${newId}`,
                username: `nv${newId}`,
                password: '123',
                email: `nv${newId}@techwms.vn`,
                role: 'Nhân viên kho',
                initials: `NV`,
                active: true,
                description: 'Tài khoản nhân viên kho mới được tạo'
              }
            ]);
            showAlert('Đã tạo tài khoản nhân viên kho mới! (Mật khẩu mặc định: 123)');
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20 transition cursor-pointer"
        >
          + Thêm nhân viên
        </button>
      </div>
      <table className="w-full text-left text-sm border-collapse">
        <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
          <tr>
            <th className="p-3">Nhân viên</th>
            <th className="p-3">Tài khoản & Email</th>
            <th className="p-3">Vai trò (Cấp quyền)</th>
            <th className="p-3">Trạng thái</th>
            <th className="p-3 text-right">Khóa / Mở TK</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {staffList.map((st) => (
            <tr key={st.id}>
              <td className="p-3">
                <div className="flex items-center space-x-2.5">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                    st.role === 'Quản lý kho'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {st.initials || 'NV'}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{st.name}</p>
                    <p className="text-[11px] text-slate-400 font-mono">ID: #{st.id}</p>
                  </div>
                </div>
              </td>
              <td className="p-3">
                <p className="text-xs font-semibold text-slate-700">{st.username || st.email.split('@')[0]}</p>
                <p className="text-xs text-slate-400">{st.email}</p>
              </td>
              <td className="p-3">
                <select
                  value={st.role}
                  onChange={(e) => {
                    const newRole = e.target.value;
                    setStaffList((prev) =>
                      prev.map((item) => (item.id === st.id ? { ...item, role: newRole } : item))
                    );
                    showAlert(`Đã đổi quyền của ${st.name} thành "${newRole}"!`);
                  }}
                  className={`border rounded-lg px-3 py-1.5 text-xs font-semibold outline-none cursor-pointer ${
                    st.role === 'Quản lý kho'
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <option value="Quản lý kho">Quản lý kho (Toàn quyền)</option>
                  <option value="Nhân viên kho">Nhân viên kho (Nghiệp vụ)</option>
                </select>
              </td>
              <td className="p-3">
                {st.active ? (
                  <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full text-xs font-semibold border border-emerald-200">
                    ● Hoạt động
                  </span>
                ) : (
                  <span className="bg-rose-50 text-rose-700 px-2.5 py-1 rounded-full text-xs font-semibold border border-rose-200">
                    ● Đã khóa
                  </span>
                )}
              </td>
              <td className="p-3 text-right">
                <button
                  onClick={() => onToggleStaff(st.id)}
                  disabled={st.id === currentUser?.id}
                  title={st.id === currentUser?.id ? 'Không thể tự khóa tài khoản của chính mình' : ''}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    st.id === currentUser?.id
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : st.active
                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {st.id === currentUser?.id ? 'Đang dùng' : st.active ? 'Khóa TK' : 'Mở TK'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
