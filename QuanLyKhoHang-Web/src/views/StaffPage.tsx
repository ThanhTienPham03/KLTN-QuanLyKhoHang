import React, { useState, FormEvent } from 'react';
import { ArrowLeftRight, Lock, Plus, X, Check, Users, Sparkles, ShieldCheck, UserCheck } from 'lucide-react';
import { User } from '../types';
import PageBanner from '../components/PageBanner';

interface StaffPageProps {
  staffList?: User[];
  setStaffList?: React.Dispatch<React.SetStateAction<User[]>>;
  onToggleStaff: (id: number | string) => Promise<void> | void;
  onCreateStaff?: (data: any) => Promise<void> | void;
  showAlert: (msg: string) => void;
  isManager?: boolean;
  currentUser?: User | null;
  onSwitchRole?: () => void;
  onGoHome?: () => void;
}

export default function StaffPage({
  staffList = [],
  onToggleStaff,
  onCreateStaff,
  isManager = true,
  currentUser,
  onSwitchRole,
  onGoHome,
}: StaffPageProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '123456',
    role: 'Nhân viên kho',
  });
  const [formError, setFormError] = useState('');

  const handleOpenModal = () => {
    const nextCode = `NV0${(staffList?.length || 0) + 1}`;
    setFormData({
      fullName: '',
      username: nextCode,
      email: '',
      password: '123456',
      role: 'Nhân viên kho',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSuggestCode = () => {
    const rnd = Math.floor(100 + Math.random() * 900);
    const code = `NV${rnd}`;
    setFormData(prev => ({
      ...prev,
      username: code,
      email: prev.email || `${code.toLowerCase()}@techwms.vn`,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.username.trim()) {
      setFormError('Vui lòng nhập họ tên và mã nhân viên/tên đăng nhập!');
      return;
    }

    if (onCreateStaff) {
      setLoading(true);
      setFormError('');
      try {
        await onCreateStaff({
          fullName: formData.fullName.trim(),
          username: formData.username.trim().toUpperCase(),
          email: formData.email.trim() || `${formData.username.trim().toLowerCase()}@techwms.vn`,
          password: formData.password || '123456',
          role: formData.role,
        });
        setIsModalOpen(false);
      } catch (err: any) {
        setFormError(err?.message || 'Không thể tạo nhân viên. Vui lòng kiểm tra lại thông tin!');
      } finally {
        setLoading(false);
      }
    }
  };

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
          Bạn đang đăng nhập với tài khoản <b>{currentUser?.fullName || currentUser?.username}</b> (Vai trò: <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">{currentUser?.role}</span>).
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

  const managerCount = staffList.filter(s => s.role === 'QUAN_LY_KHO' || s.rawRole === 'QUAN_LY_KHO').length;
  const staffCount = staffList.length - managerCount;
  const activeCount = staffList.filter(s => s.active !== false).length;

  return (
    <div className="space-y-6">
      {/* Hero Banner Chuyên Nghiệp */}
      <PageBanner
        badge="HỆ THỐNG PHÂN QUYỀN • NHÂN SỰ KHO"
        badgeDotColor="bg-rose-400"
        title="Quản Lý Tài Khoản & Phân Quyền Nhân Sự"
        icon={Users}
        iconGradient="from-rose-600 via-pink-600 to-indigo-600"
        stats={[
          { label: 'Tổng nhân sự', value: `${staffList.length} tài khoản`, icon: Users, color: 'blue' },
          { label: 'Cấp Quản lý', value: `${managerCount} người`, icon: ShieldCheck, color: 'purple' },
          { label: 'Thủ kho tác nghiệp', value: `${staffCount} người`, icon: UserCheck, color: 'emerald' },
          { label: 'Đang hoạt động', value: `${activeCount}/${staffList.length}`, icon: Check, color: 'sky' },
        ]}
        actions={
          <button
            onClick={handleOpenModal}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg shadow-blue-600/30 transition-all cursor-pointer flex items-center space-x-1.5 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm nhân viên mới</span>
          </button>
        }
      />

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">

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
              <tr key={String(st.id)} className="hover:bg-slate-50/70 transition-colors">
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
                      <p className="font-semibold text-slate-800">{st.name || st.fullName}</p>
                      <p className="text-[11px] text-slate-400 font-mono">ID: #{st.id}</p>
                    </div>
                  </div>
                </td>
                <td className="p-3">
                  <p className="text-xs font-semibold text-slate-700">{st.username}</p>
                  <p className="text-xs text-slate-400">{st.email}</p>
                </td>
                <td className="p-3">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    st.role === 'Quản lý kho'
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}>
                    {st.role}
                  </span>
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
            {staffList.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400 text-xs">
                  Không có nhân viên nào trong cơ sở dữ liệu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Thêm nhân viên mới */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-800 text-base">Thêm Nhân Viên Mới (Lưu vào Database)</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 rounded-xl text-xs border border-rose-200">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Họ và tên <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Ví dụ: Nguyễn Văn An"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-800"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Mã nhân sự / Tên đăng nhập <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleSuggestCode}
                    className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold flex items-center space-x-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Gợi ý mã</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value.toUpperCase() })}
                  placeholder="Ví dụ: NV03"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-800 font-mono font-bold uppercase"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="nv03@techwms.vn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Mật khẩu khởi tạo
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Vai trò phân quyền
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-700 font-medium"
                >
                  <option value="Nhân viên kho">Nhân viên kho (Nghiệp vụ)</option>
                  <option value="Quản lý kho">Quản lý kho (Toàn quyền)</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-600/20 flex items-center space-x-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{loading ? 'Đang tạo...' : 'Tạo tài khoản DB'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
