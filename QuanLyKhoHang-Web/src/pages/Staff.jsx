import React, { useState } from 'react';
import { Lock, Unlock, Plus, History, X, Save, UserCheck, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { userApi } from '../api/userApi';

function CreateUserModal({ onClose, onSave }) {
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    role: 'NHAN_VIEN_KHO',
    active: true,
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.fullName.trim()) return;
    onSave(form);
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" style={{ maxWidth: 460 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f1f5f9' }}>
            Tạo tài khoản nhân sự mới
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
              Tên đăng nhập *
            </label>
            <input
              className="input-dark"
              placeholder="VD: tranvankho"
              value={form.username}
              onChange={e => set('username', e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
              Họ và tên *
            </label>
            <input
              className="input-dark"
              placeholder="VD: Trần Văn Kho"
              value={form.fullName}
              onChange={e => set('fullName', e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
              Email công tác
            </label>
            <input
              className="input-dark"
              type="email"
              placeholder="kho@techwms.vn"
              value={form.email}
              onChange={e => set('email', e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
              Mật khẩu khởi tạo
            </label>
            <input
              className="input-dark"
              type="password"
              placeholder="Mặc định: 123456"
              value={form.password}
              onChange={e => set('password', e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
              Vai trò &amp; Phân quyền
            </label>
            <select
              className="select-dark"
              style={{ width: '100%' }}
              value={form.role}
              onChange={e => set('role', e.target.value)}
            >
              <option value="NHAN_VIEN_KHO">Nhân viên kho (Lập phiếu nhập/xuất &amp; quét IMEI)</option>
              <option value="QUAN_LY_KHO">Quản lý kho (Duyệt phiếu, chốt sổ, quản lý nhân sự)</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button type="button" className="btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
              <Save size={14} /> Khởi tạo tài khoản
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Staff() {
  const { staffList, auditLogs, currentUser, refreshData, showToast } = useApp();
  const [modalOpen, setModalOpen] = useState(false);

  const isManager = currentUser?.role === 'QUAN_LY_KHO';

  const toggleLock = async (u) => {
    if (u.id === currentUser?.id) {
      showToast('Không thể tự khóa tài khoản của chính mình!', 'warning');
      return;
    }

    try {
      await userApi.toggleActive(u.id);
      showToast(`${u.active ? 'Đã khóa' : 'Đã mở khóa'} tài khoản của ${u.fullName}`, u.active ? 'warning' : 'success');
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Lỗi thao tác tài khoản', 'error');
    }
  };

  const handleCreateUser = async (formData) => {
    try {
      await userApi.create(formData);
      showToast(`Đã tạo tài khoản cho ${formData.fullName} thành công!`, 'success');
      setModalOpen(false);
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Lỗi tạo tài khoản', 'error');
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>

      {/* Staff Cards Column */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="card-dark anim-fade-up" style={{ padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center', background: 'rgba(99,102,241,.1)', border: '1px solid rgba(99,102,241,.2)', borderRadius: 8, padding: '4px 10px', fontSize: 11, fontWeight: 600, color: '#818cf8', marginBottom: 6 }}>
              Use Case: Quản lý nhân viên &amp; Phân quyền (Quản lý kho)
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9' }}>
              Danh Sách Nhân Sự &amp; Cấp Quyền Hệ Thống
            </div>
          </div>

          {isManager && (
            <button className="btn-primary" onClick={() => setModalOpen(true)}>
              <Plus size={14} /> Thêm nhân viên
            </button>
          )}
        </div>

        {/* Cards grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
          {staffList.map((s) => {
            const isUserAdmin = s.role === 'QUAN_LY_KHO';

            return (
              <div
                key={s.id || s.username}
                className="card-dark"
                style={{
                  padding: 20,
                  opacity: s.active ? 1 : 0.65,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 12,
                    background: isUserAdmin ? 'linear-gradient(135deg,rgba(99,102,241,.4),rgba(139,92,246,.3))' : 'linear-gradient(135deg,rgba(16,185,129,.4),rgba(5,150,105,.3))',
                    border: isUserAdmin ? '1px solid rgba(99,102,241,.5)' : '1px solid rgba(16,185,129,.5)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 14, fontWeight: 800, color: isUserAdmin ? '#a5b4fc' : '#6ee7b7',
                    flexShrink: 0,
                  }}>
                    {getInitials(s.fullName)}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {s.fullName}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 1 }}>
                      @{s.username} • {s.email || 'Chưa cập nhật email'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,.05)', paddingTop: 12 }}>
                  <span className={`badge ${isUserAdmin ? 'badge-info' : 'badge-success'}`} style={{ fontSize: 11 }}>
                    {isUserAdmin ? '👑 Quản lý kho' : '📦 Nhân viên kho'}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: s.active ? '#34d399' : '#fb7185' }}>
                      {s.active ? 'Đang hoạt động' : 'Đã khóa'}
                    </span>

                    {isManager && s.id !== currentUser?.id && (
                      <button
                        onClick={() => toggleLock(s)}
                        title={s.active ? "Khóa tài khoản" : "Mở khóa tài khoản"}
                        style={{
                          background: s.active ? 'rgba(244,63,94,.1)' : 'rgba(34,197,94,.1)',
                          border: s.active ? '1px solid rgba(244,63,94,.3)' : '1px solid rgba(34,197,94,.3)',
                          color: s.active ? '#fb7185' : '#34d399',
                          padding: '5px 8px', borderRadius: 8, cursor: 'pointer',
                          display: 'flex', alignItems: 'center',
                        }}
                      >
                        {s.active ? <Lock size={13} /> : <Unlock size={13} />}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Column: Audit Logs History */}
      <div className="card-dark anim-fade-up d-120" style={{ padding: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <History size={16} color="#818cf8" />
          <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9' }}>
            Nhật Ký Kiểm Toán Toàn Bộ
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 600, overflowY: 'auto' }}>
          {auditLogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: '#64748b', fontSize: 12 }}>
              Chưa có dữ liệu nhật ký kiểm toán
            </div>
          ) : (
            auditLogs.map((log, i) => (
              <div key={log.id || i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <div style={{
                  width: 7, height: 7, borderRadius: '50%',
                  background: '#818cf8', marginTop: 6, flexShrink: 0,
                  boxShadow: '0 0 6px #818cf8',
                }} />
                <div>
                  <div style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.4 }}>
                    <strong style={{ color: '#818cf8' }}>{log.user?.fullName || log.user?.username || 'Hệ thống'}</strong>: {log.description || log.action}
                  </div>
                  <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 2 }}>
                    {log.createdAt ? new Date(log.createdAt).toLocaleString('vi-VN') : 'Vừa xong'}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {modalOpen && (
        <CreateUserModal
          onClose={() => setModalOpen(false)}
          onSave={handleCreateUser}
        />
      )}
    </div>
  );
}
