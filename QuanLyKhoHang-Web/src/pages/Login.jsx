import React, { useState } from 'react';
import { Boxes, ShieldCheck, Eye, EyeOff, LogIn, Sparkles, User, KeyRound, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const { login, loading } = useApp();
  const [showPass, setShowPass] = useState(false);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('123456');

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    if (!username.trim() || !password.trim()) return;
    try {
      await login(username.trim(), password);
    } catch {
      // toast shown in context
    }
  };

  const selectQuickAccount = (u, p) => {
    setUsername(u);
    setPassword(p);
  };

  const features = [
    { icon: '🏷️', title: 'Quản lý Serial / IMEI', desc: 'Kiểm soát từng thiết bị điện tử theo mã IMEI thời gian thực.' },
    { icon: '⚡', title: 'Duyệt phiếu Nhập / Xuất', desc: 'Phê duyệt 2 cấp: Nhân viên lập phiếu, Quản lý kho duyệt.' },
    { icon: '🔒', title: 'Chốt sổ tồn kho kỳ tháng', desc: 'Bảo toàn số liệu kiểm toán, ngăn chặn chỉnh sửa trái phép.' },
    { icon: '🛡️', title: 'Phân quyền chặt chẽ RBAC', desc: 'Tách biệt rõ ràng quyền Quản lý kho và Nhân viên kho.' },
  ];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #050b18 0%, #0a1636 50%, #060d24 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Decorative ambient orbs */}
      <div style={{
        position: 'absolute', top: '-15%', left: '-10%',
        width: 520, height: 520, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,.18) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: '-20%', right: '-5%',
        width: 600, height: 600, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(139,92,246,.15) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div className="anim-fade-up" style={{
        display: 'flex',
        width: '100%', maxWidth: 940,
        background: 'rgba(10,18,40,.85)',
        border: '1px solid rgba(148,163,184,.12)',
        borderRadius: 24,
        overflow: 'hidden',
        boxShadow: '0 40px 90px rgba(0,0,0,.6)',
        backdropFilter: 'blur(24px)',
      }}>
        {/* Left panel: Product Branding */}
        <div style={{
          flex: '0 0 440px',
          background: 'linear-gradient(160deg, rgba(79,70,229,.35) 0%, rgba(109,40,217,.25) 100%)',
          borderRight: '1px solid rgba(99,102,241,.15)',
          padding: '48px 40px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 14,
                background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 6px 20px rgba(99,102,241,.5)',
              }}>
                <Boxes size={22} color="#fff" />
              </div>
              <div>
                <span style={{ fontWeight: 800, fontSize: 20, color: '#f8fafc', letterSpacing: '-0.3px' }}>
                  TechWMS Pro
                </span>
                <span style={{ marginLeft: 8, fontSize: 10, background: 'rgba(99,102,241,.3)', border: '1px solid rgba(99,102,241,.4)', color: '#a5b4fc', padding: '2px 8px', borderRadius: 20, fontWeight: 700 }}>
                  v2.0 LIVE
                </span>
              </div>
            </div>

            <h2 style={{ fontSize: 24, fontWeight: 700, color: '#f1f5f9', lineHeight: 1.35, marginBottom: 12 }}>
              Hệ Thống Quản Lý Kho Hàng Điện Tử Công Nghệ
            </h2>
            <p style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.6, margin: 0 }}>
              Giải pháp toàn diện đồng bộ mã nguồn Spring Boot &amp; React Vite: kiểm soát mã IMEI, luồng phê duyệt 2 cấp và chốt sổ kỳ kho an toàn.
            </p>

            {/* Feature Highlights */}
            <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {features.map((f, i) => (
                <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 16, lineHeight: 1.3 }}>{f.icon}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{f.title}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 1 }}>{f.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            fontSize: 11.5, color: '#64748b', paddingTop: 24,
            borderTop: '1px solid rgba(255,255,255,.06)',
          }}>
            <ShieldCheck size={14} color="#34d399" />
            <span>Khóa luận tốt nghiệp — Khoa CNTT - IUH</span>
          </div>
        </div>

        {/* Right panel: Login form */}
        <div style={{ flex: 1, padding: '48px 44px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ marginBottom: 28 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: '#f8fafc', margin: '0 0 6px' }}>
              Đăng nhập tài khoản
            </h1>
            <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
              Được đồng bộ trực tiếp với cơ sở dữ liệu MySQL Backend.
            </p>
          </div>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Username */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#94a3b8', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Tài khoản đăng nhập
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input-dark"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Nhập tên đăng nhập..."
                  disabled={loading}
                  style={{ paddingLeft: 38 }}
                />
                <User size={15} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              </div>
            </div>

            {/* Password */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#94a3b8', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Mật khẩu
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input-dark"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={loading}
                  style={{ paddingLeft: 38, paddingRight: 44 }}
                />
                <KeyRound size={15} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: 'absolute', right: 13, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: '#64748b', display: 'flex', padding: 2,
                  }}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Quick Fill accounts */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Sparkles size={12} color="#818cf8" />
                <span>CHỌN TÀI KHOẢN MẪU TỪ BACKEND:</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => selectQuickAccount('admin', '123456')}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: username === 'admin' ? 'rgba(99,102,241,.2)' : 'rgba(255,255,255,.03)',
                    border: username === 'admin' ? '1px solid rgba(99,102,241,.5)' : '1px solid rgba(255,255,255,.08)',
                    color: '#e2e8f0',
                    fontSize: 12,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all .2s',
                  }}
                >
                  <div style={{ fontWeight: 600, color: '#818cf8' }}>👑 admin</div>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>Quản lý kho (Full quyền)</div>
                </button>

                <button
                  type="button"
                  onClick={() => selectQuickAccount('nhanvien', '123456')}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: username === 'nhanvien' ? 'rgba(34,197,94,.2)' : 'rgba(255,255,255,.03)',
                    border: username === 'nhanvien' ? '1px solid rgba(34,197,94,.5)' : '1px solid rgba(255,255,255,.08)',
                    color: '#e2e8f0',
                    fontSize: 12,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all .2s',
                  }}
                >
                  <div style={{ fontWeight: 600, color: '#4ade80' }}>📦 nhanvien</div>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>Nhân viên kho (Lập phiếu)</div>
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ justifyContent: 'center', marginTop: 8, padding: '13px 20px', fontSize: 14.5 }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Đang xác thực Backend...
                </>
              ) : (
                <>
                  <LogIn size={16} />
                  Đăng nhập vào hệ thống
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
