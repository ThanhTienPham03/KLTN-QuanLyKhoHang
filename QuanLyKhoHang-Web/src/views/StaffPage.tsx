import React, { useState, FormEvent } from 'react';
import { ArrowLeftRight, Lock, Plus, X, Check, Users, Sparkles, ShieldCheck, UserCheck, Pencil, Trash2, KeyRound, AlertTriangle } from 'lucide-react';
import { User } from '../types';
import PageBanner from '../components/PageBanner';

interface StaffPageProps {
  staffList?: User[];
  setStaffList?: React.Dispatch<React.SetStateAction<User[]>>;
  onToggleStaff: (id: number | string) => Promise<void> | void;
  onCreateStaff?: (data: any) => Promise<void> | void;
  onUpdateStaff?: (id: number | string, data: any) => Promise<void> | void;
  onDeleteStaff?: (id: number | string, name?: string) => Promise<void> | void;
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
  onUpdateStaff,
  onDeleteStaff,
  showAlert,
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

  // ─── State Chỉnh sửa thông tin & Đổi mật khẩu ────────────────────────
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editFormData, setEditFormData] = useState({
    id: '' as number | string,
    fullName: '',
    username: '',
    email: '',
    password: '',
    role: 'Nhân viên kho',
    active: true,
  });
  const [editFormError, setEditFormError] = useState('');

  // ─── State Xóa tài khoản ─────────────────────────────────────────────
  const [deletingStaff, setDeletingStaff] = useState<User | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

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

    const effectiveCode = formData.username.trim().toUpperCase();
    const effectiveEmail = (formData.email.trim() || `${formData.username.trim().toLowerCase()}@techwms.vn`).toLowerCase();

    // 1. Kiểm tra trùng mã nhân viên / username
    const isCodeDuplicate = staffList.some(
      s => (s.username || '').trim().toUpperCase() === effectiveCode
    );
    if (isCodeDuplicate) {
      const errMsg = `Mã nhân viên / Tên đăng nhập "${effectiveCode}" đã tồn tại! Vui lòng chọn mã khác.`;
      setFormError(errMsg);
      showAlert(errMsg);
      return;
    }

    // 2. Kiểm tra trùng email
    const isEmailDuplicate = staffList.some(
      s => (s.email || '').trim().toLowerCase() === effectiveEmail
    );
    if (isEmailDuplicate) {
      const errMsg = `Email "${effectiveEmail}" đã tồn tại trong hệ thống! Không thể tạo tài khoản.`;
      setFormError(errMsg);
      showAlert(errMsg);
      return;
    }

    if (onCreateStaff) {
      setLoading(true);
      setFormError('');
      try {
        await onCreateStaff({
          fullName: formData.fullName.trim(),
          username: effectiveCode,
          email: effectiveEmail,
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

  // ─── Handlers Chỉnh sửa & Xóa ────────────────────────────────────────
  const handleOpenEditModal = (st: User) => {
    if (st.id == null) return;
    setEditFormData({
      id: st.id,
      fullName: st.fullName || st.name || '',
      username: st.username || '',
      email: st.email || '',
      password: '',
      role: (st.role === 'Quản lý kho' || st.role === 'QUAN_LY_KHO') ? 'Quản lý kho' : 'Nhân viên kho',
      active: st.active !== false,
    });
    setEditFormError('');
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editFormData.fullName.trim()) {
      setEditFormError('Vui lòng nhập họ và tên nhân viên!');
      return;
    }

    const cleanEmail = editFormData.email.trim().toLowerCase();
    if (cleanEmail) {
      const isDuplicate = staffList.some(
        s => String(s.id) !== String(editFormData.id) && (s.email || '').trim().toLowerCase() === cleanEmail
      );
      if (isDuplicate) {
        setEditFormError(`Email "${cleanEmail}" đã được sử dụng bởi nhân viên khác!`);
        return;
      }
    }

    if (editFormData.password.trim() && editFormData.password.trim().length < 6) {
      setEditFormError('Mật khẩu mới phải có ít nhất 6 ký tự!');
      return;
    }

    if (onUpdateStaff) {
      setEditLoading(true);
      setEditFormError('');
      try {
        await onUpdateStaff(editFormData.id, {
          username: editFormData.username,
          fullName: editFormData.fullName.trim(),
          email: cleanEmail,
          password: editFormData.password.trim() || undefined,
          role: editFormData.role,
          active: editFormData.active,
        });
        setIsEditModalOpen(false);
      } catch (err: any) {
        setEditFormError(err?.message || 'Không thể cập nhật nhân viên. Vui lòng kiểm tra lại!');
      } finally {
        setEditLoading(false);
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingStaff || deletingStaff.id == null || !onDeleteStaff) return;
    setDeleteLoading(true);
    try {
      await onDeleteStaff(deletingStaff.id, deletingStaff.fullName || deletingStaff.username);
      setDeletingStaff(null);
    } catch (err: any) {
      showAlert(err?.message || 'Có lỗi xảy ra khi xóa tài khoản!');
    } finally {
      setDeleteLoading(false);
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
        <div className="overflow-x-auto rounded-xl border border-slate-300">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-100/80 text-blue-700 uppercase text-xs font-bold border-b border-slate-300">
              <tr>
                <th className="px-4 py-3.5 w-12 text-center">STT</th>
                <th className="px-4 py-3.5">Nhân viên</th>
                <th className="px-4 py-3.5">Tài khoản &amp; Email</th>
                <th className="px-4 py-3.5">Vai trò (Cấp quyền)</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 text-xs">
            {staffList.map((st, idx) => (
              <tr
                key={String(st.id)}
                className={`${idx % 2 === 1 ? 'bg-blue-100/70' : 'bg-white'} hover:bg-blue-200/50 transition-colors`}
              >
                <td className="px-4 py-3.5 text-center text-slate-400 font-mono font-medium">
                  {idx + 1}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                      st.role === 'Quản lý kho'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {st.initials || 'NV'}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{st.name || st.fullName}</p>
                      <p className="text-[11px] text-slate-400 font-mono">ID: #{st.id}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <p className="text-xs font-semibold text-slate-700">{st.username}</p>
                  <p className="text-xs text-slate-400">{st.email}</p>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    st.role === 'Quản lý kho'
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}>
                    {st.role}
                  </span>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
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
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end space-x-1.5">
                    {/* Nút Sửa thông tin & đổi mật khẩu */}
                    <button
                      onClick={() => handleOpenEditModal(st)}
                      title="Sửa thông tin & Đổi mật khẩu"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition cursor-pointer flex items-center space-x-1 text-xs font-semibold"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Sửa</span>
                    </button>

                    {/* Nút Khóa / Mở tài khoản */}
                    <button
                      onClick={() => st.id != null && onToggleStaff(st.id)}
                      disabled={st.id == null || st.id === currentUser?.id}
                      title={st.id === currentUser?.id ? 'Không thể tự khóa tài khoản của chính mình' : st.active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                        st.id === currentUser?.id
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed border-slate-200'
                          : st.active
                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {st.id === currentUser?.id ? 'Đang dùng' : st.active ? 'Khóa' : 'Mở'}
                    </button>

                    {/* Nút Xóa tài khoản */}
                    <button
                      onClick={() => setDeletingStaff(st)}
                      disabled={st.id === currentUser?.id}
                      title={st.id === currentUser?.id ? 'Không thể tự xóa tài khoản của chính mình' : 'Xóa tài khoản'}
                      className={`px-2.5 py-1.5 rounded-lg border transition cursor-pointer flex items-center space-x-1 text-xs font-semibold ${
                        st.id === currentUser?.id
                          ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                          : 'border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Xóa</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {staffList.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                  Không có nhân viên nào trong cơ sở dữ liệu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Modal Thêm nhân viên mới */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-800 text-base">Thêm Nhân Viên Mới</h3>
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
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${
                    formData.username.trim() && staffList.some(s => (s.username || '').trim().toUpperCase() === formData.username.trim().toUpperCase())
                      ? 'border-rose-400 bg-rose-50/50 focus:border-rose-500'
                      : 'border-slate-200 bg-slate-50 focus:border-blue-500'
                  } focus:bg-white outline-none text-sm text-slate-800 font-mono font-bold uppercase`}
                  required
                />
                {formData.username.trim() && staffList.some(s => (s.username || '').trim().toUpperCase() === formData.username.trim().toUpperCase()) && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">
                    ⚠️ Mã nhân sự này đã tồn tại trong hệ thống!
                  </p>
                )}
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
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${
                    formData.email.trim() && staffList.some(s => (s.email || '').trim().toLowerCase() === formData.email.trim().toLowerCase())
                      ? 'border-rose-400 bg-rose-50/50 focus:border-rose-500'
                      : 'border-slate-200 bg-slate-50 focus:border-blue-500'
                  } focus:bg-white outline-none text-sm text-slate-800`}
                />
                {formData.email.trim() && staffList.some(s => (s.email || '').trim().toLowerCase() === formData.email.trim().toLowerCase()) && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">
                    ⚠️ Email này đã tồn tại trong hệ thống! Vui lòng sử dụng email khác.
                  </p>
                )}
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
                  <option value="Nhân viên kho">Nhân viên kho</option>
                  <option value="Quản lý kho">Quản lý kho</option>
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
                  <span>{loading ? 'Đang tạo...' : 'Tạo tài khoản'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Chỉnh Sửa Thông Tin Nhân Viên & Đổi Mật Khẩu */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Chỉnh Sửa Thông Tin Nhân Viên</h3>
                  <p className="text-[11px] text-slate-500 font-mono">Tài khoản: {editFormData.username}</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              {editFormError && (
                <div className="p-3 bg-rose-50 text-rose-700 rounded-xl text-xs border border-rose-200">
                  {editFormError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Họ và tên <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={editFormData.fullName}
                  onChange={(e) => setEditFormData({ ...editFormData, fullName: e.target.value })}
                  placeholder="Ví dụ: Nguyễn Văn An"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Mã nhân sự / Tên đăng nhập
                </label>
                <input
                  type="text"
                  value={editFormData.username}
                  disabled
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 outline-none text-sm font-mono font-bold uppercase cursor-not-allowed"
                />
                <p className="text-[11px] text-slate-400 mt-1">Mã nhân sự là định danh cố định không thể sửa đổi.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  placeholder="nhanvien@techwms.vn"
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${
                    editFormData.email.trim() &&
                    staffList.some(
                      s => String(s.id) !== String(editFormData.id) && (s.email || '').trim().toLowerCase() === editFormData.email.trim().toLowerCase()
                    )
                      ? 'border-rose-400 bg-rose-50/50 focus:border-rose-500'
                      : 'border-slate-200 bg-slate-50 focus:border-blue-500'
                  } focus:bg-white outline-none text-sm text-slate-800`}
                />
                {editFormData.email.trim() &&
                  staffList.some(
                    s => String(s.id) !== String(editFormData.id) && (s.email || '').trim().toLowerCase() === editFormData.email.trim().toLowerCase()
                  ) && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">
                      ⚠️ Email này đã được sử dụng bởi nhân viên khác trong hệ thống!
                    </p>
                  )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>Mật khẩu mới (Tùy chọn)</span>
                  <span className="text-[11px] font-normal text-slate-400 lowercase">để trống nếu giữ nguyên</span>
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={editFormData.password}
                    onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
                    placeholder="Nhập mật khẩu mới nếu muốn đổi..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-800 pr-10"
                  />
                  <KeyRound className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Nếu đổi, mật khẩu mới phải có tối thiểu 6 ký tự.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Vai trò phân quyền
                </label>
                <select
                  value={editFormData.role}
                  onChange={(e) => setEditFormData({ ...editFormData, role: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-700 font-medium"
                >
                  <option value="Nhân viên kho">Nhân viên kho</option>
                  <option value="Quản lý kho">Quản lý kho</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-600/20 flex items-center space-x-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editLoading ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác Nhận Xóa Tài Khoản */}
      {deletingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-2">
                <h3 className="text-base font-bold text-slate-800">Xác Nhận Xóa Tài Khoản</h3>
                <p className="text-sm text-slate-600">
                  Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản nhân viên{' '}
                  <span className="font-bold text-slate-800">"{deletingStaff.fullName || deletingStaff.name || deletingStaff.username}"</span>{' '}
                  (Mã: <span className="font-mono font-semibold text-slate-700">{deletingStaff.username}</span>) không?
                </p>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-2 text-xs text-amber-800">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  <b>Lưu ý:</b> Nếu nhân viên này đã có lịch sử tạo phiếu xuất/nhập kho hoặc giao dịch, hệ thống sẽ đề xuất chọn <b>Khóa tài khoản</b> để bảo đảm toàn vẹn dữ liệu sổ sách.
                </p>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeletingStaff(null)}
                  disabled={deleteLoading}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deleteLoading}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white rounded-xl text-sm font-semibold shadow-md shadow-rose-600/20 flex items-center space-x-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{deleteLoading ? 'Đang xóa...' : 'Xác nhận xóa'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
