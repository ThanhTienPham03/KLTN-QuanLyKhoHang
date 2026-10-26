import React, { useState, FormEvent } from 'react';
import {
  Boxes,
  Lock,
  LogIn,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  User,
  Mail,
  Shield,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

type AuthMode = 'login' | 'register';

export default function LoginPage() {
  const { login, register } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');

  // Login form state
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  // Register form state
  const [regFullName, setRegFullName] = useState<string>('');
  const [regUsername, setRegUsername] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPassword, setRegPassword] = useState<string>('123456');
  const [regRole, setRegRole] = useState<string>('NHAN_VIEN_KHO');
  const [showRegPassword, setShowRegPassword] = useState<boolean>(false);

  // Xử lý đăng nhập
  const handleLogin = async (e?: FormEvent) => {
    e?.preventDefault?.();
    if (!username.trim() || !password) {
      setError('Vui lòng nhập tên đăng nhập và mật khẩu!');
      return;
    }
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      await login(username.trim(), password);
    } catch (err: any) {
      setError(err?.message || 'Tài khoản hoặc mật khẩu không chính xác!');
    } finally {
      setLoading(false);
    }
  };

  // Đăng nhập nhanh 1-chạm
  const handleQuickLogin = async (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      await login(u, p);
    } catch (err: any) {
      setError(err?.message || 'Lỗi đăng nhập nhanh');
    } finally {
      setLoading(false);
    }
  };

  // Tự động sinh mã nhân viên ngẫu nhiên đẹp
  const handleGenerateCode = () => {
    const randomNum = Math.floor(100 + Math.random() * 900);
    const code = `NV${randomNum}`;
    setRegUsername(code);
    if (!regEmail && regFullName) {
      const slug = regFullName.toLowerCase().replace(/\s+/g, '.');
      setRegEmail(`${slug}@techwms.vn`);
    } else if (!regEmail) {
      setRegEmail(`${code.toLowerCase()}@techwms.vn`);
    }
  };

  // Xử lý tạo tài khoản nhân sự
  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!regFullName.trim() || !regUsername.trim()) {
      setError('Vui lòng điền đầy đủ họ tên và mã nhân viên/tên đăng nhập!');
      return;
    }
    if (!regPassword || regPassword.length < 6) {
      setError('Mật khẩu khởi tạo phải từ 6 ký tự trở lên!');
      return;
    }

    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const email = regEmail.trim() || `${regUsername.trim().toLowerCase()}@techwms.vn`;
      await register({
        fullName: regFullName.trim(),
        username: regUsername.trim().toUpperCase(),
        email: email,
        password: regPassword,
        role: regRole,
      });

      setSuccessMsg(`Tạo tài khoản thành công! Đang tự động đăng nhập vào hệ thống...`);

      // Tự động đăng nhập luôn với tài khoản vừa tạo
      setTimeout(async () => {
        try {
          await login(regUsername.trim().toUpperCase(), regPassword);
        } catch {
          // Nếu tự động login có độ trễ, chuyển sang tab login cho người dùng
          setUsername(regUsername.trim().toUpperCase());
          setPassword(regPassword);
          setMode('login');
          setLoading(false);
        }
      }, 700);
    } catch (err: any) {
      setError(err?.message || 'Không thể tạo tài khoản nhân sự. Vui lòng kiểm tra lại!');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 sm:p-6 font-sans antialiased text-slate-800">
      {/* Container chính */}
      <div className="w-full max-w-md">
        {/* Header thương hiệu */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-2xl shadow-lg shadow-blue-500/25 mb-3">
            <Boxes className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">TechWMS</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Hệ Thống Quản Lý Kho Hàng Điện Tử &amp; Công Nghệ
          </p>
        </div>

        {/* Card Đăng nhập / Tạo tài khoản */}
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200/80 p-6 sm:p-8">
          {/* Segmented Control chuyển Tab */}
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl mb-6 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setSuccessMsg('');
              }}
              className={`py-2 rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-blue-600 shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Đăng nhập</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                setSuccessMsg('');
              }}
              className={`py-2 rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-blue-600 shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Tạo tài khoản nhân sự</span>
            </button>
          </div>

          {/* Thông báo lỗi */}
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-start space-x-2 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
              <span className="leading-relaxed font-medium">{error}</span>
            </div>
          )}

          {/* Thông báo thành công */}
          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-start space-x-2 animate-in fade-in duration-200">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500 mt-0.5" />
              <span className="leading-relaxed font-medium">{successMsg}</span>
            </div>
          )}

          {/* ══════════════ TAB 1: FORM ĐĂNG NHẬP ══════════════ */}
          {mode === 'login' && (
            <div>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Tên đăng nhập hoặc Email
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="login-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin, nhanvien hoặc email..."
                      className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  id="btn-login"
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl shadow-md shadow-blue-500/20 transition flex items-center justify-center space-x-2 text-xs cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{loading ? 'Đang xác thực...' : 'Đăng nhập vào Hệ thống'}</span>
                </button>
              </form>

              {/* Đăng nhập nhanh tài khoản mẫu */}
              <div className="mt-6 pt-5 border-t border-slate-100">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 text-center">
                  ⚡ Chọn nhanh tài khoản demo
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('admin', '123456')}
                    className="p-2.5 bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 rounded-xl text-left transition group cursor-pointer"
                  >
                    <div className="flex items-center space-x-1.5 text-blue-700 font-bold text-xs">
                      <span>👔</span>
                      <span>Quản lý kho</span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">admin</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('nhanvien', '123456')}
                    className="p-2.5 bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 rounded-xl text-left transition group cursor-pointer"
                  >
                    <div className="flex items-center space-x-1.5 text-emerald-700 font-bold text-xs">
                      <span>📦</span>
                      <span>Nhân viên kho</span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">nhanvien</p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════ TAB 2: TẠO TÀI KHOẢN NHÂN SỰ ══════════════ */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Họ và tên nhân viên <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Văn An"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Mã nhân sự / Tên đăng nhập <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateCode}
                    className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold flex items-center space-x-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Gợi ý mã</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value.toUpperCase())}
                    placeholder="Ví dụ: NV03, NV_KHO1..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition uppercase"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email công việc
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="an.nguyen@techwms.vn"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mật khẩu <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Mặc định: 123456"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Vai trò phân quyền
                  </label>
                  <div className="relative">
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition cursor-pointer"
                    >
                      <option value="NHAN_VIEN_KHO">📦 Nhân viên kho</option>
                      <option value="QUAN_LY_KHO">👔 Quản lý kho</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl shadow-md shadow-blue-500/20 transition flex items-center justify-center space-x-2 text-xs cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>{loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản & Đăng nhập ngay'}</span>
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-xs text-slate-500 hover:text-blue-600 transition font-medium cursor-pointer"
                >
                  Đã có tài khoản? <span className="font-bold text-blue-600 underline">Đăng nhập ngay</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer ghi chú hệ thống */}
        <div className="text-center mt-5 text-[11px] text-slate-400 flex items-center justify-center space-x-2">
          <Shield className="w-3.5 h-3.5 text-slate-400" />
          <span>Hệ thống bảo mật JWT • Cơ sở dữ liệu MySQL</span>
        </div>
      </div>
    </div>
  );
}
