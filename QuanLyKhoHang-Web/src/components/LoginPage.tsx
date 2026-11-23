import React, { useState, FormEvent } from 'react';
import {
  Boxes,
  Lock,
  LogIn,
  AlertCircle,
  Eye,
  EyeOff,
  User,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const { login } = useApp();

  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [showForgotNote, setShowForgotNote] = useState<boolean>(false);

  // Xử lý gửi biểu mẫu đăng nhập
  const handleLogin = async (e?: FormEvent) => {
    e?.preventDefault?.();
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu!');
      return;
    }

    setError('');
    setLoading(true);
    try {
      await login(username.trim(), password);
    } catch (err: any) {
      setError(err?.message || 'Tên đăng nhập hoặc mật khẩu không chính xác!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 relative flex flex-col justify-center items-center p-4 sm:p-6 font-sans antialiased text-slate-800 overflow-hidden">
      {/* Nền hiệu ứng vòm sáng tinh tế (Ambient Background Accents) */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[380px] bg-gradient-to-b from-blue-100/60 via-indigo-50/40 to-transparent blur-3xl -z-10 pointer-events-none" />
      <div className="absolute -top-32 right-1/4 w-72 h-72 bg-blue-400/10 rounded-full blur-2xl -z-10 pointer-events-none" />
      <div className="absolute -bottom-32 left-1/4 w-72 h-72 bg-indigo-400/10 rounded-full blur-2xl -z-10 pointer-events-none" />

      {/* Khung nội dung chính */}
      <div className="w-full max-w-md relative z-10 animate-in fade-in zoom-in-95 duration-300">
        {/* Header thương hiệu */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-2xl shadow-xl shadow-blue-500/25 mb-3 ring-4 ring-white">
            <Boxes className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 flex items-center justify-center gap-1.5">
            TechWMS
            <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
              Kho Thông Minh
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Hệ Thống Quản Lý Kho Hàng Điện Tử &amp; Công Nghệ
          </p>
        </div>

        {/* Card Đăng nhập */}
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-200/90 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-800">Đăng nhập hệ thống</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Vui lòng nhập tài khoản nhân sự được cấp để làm việc
            </p>
          </div>

          {/* Thông báo lỗi nếu có */}
          {error && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-start space-x-2.5 animate-in fade-in duration-200 shadow-sm">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
              <div className="leading-relaxed font-medium">{error}</div>
            </div>
          )}

          {/* Form đăng nhập duy nhất */}
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Input: Tên đăng nhập */}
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
                  autoComplete="username"
                  autoFocus
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none transition shadow-sm"
                  required
                />
              </div>
            </div>

            {/* Input: Mật khẩu */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Mật khẩu
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotNote(!showForgotNote)}
                  className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold transition cursor-pointer"
                >
                  Quên mật khẩu?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu của bạn"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none transition shadow-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer transition"
                  title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Nhắc nhở quên mật khẩu nếu người dùng bấm */}
            {showForgotNote && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 flex items-start gap-2 animate-in fade-in duration-200">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Vì lý do an toàn bảo mật kho hàng, vui lòng liên hệ trực tiếp <strong>Quản lý kho</strong> hoặc quản trị viên IT để được cấp lại mật khẩu.
                </span>
              </div>
            )}

            {/* Tùy chọn nhớ đăng nhập */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center space-x-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-blue-600 bg-slate-100 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-xs text-slate-600 font-medium">Ghi nhớ đăng nhập</span>
              </label>
            </div>

            {/* Nút gửi Đăng nhập */}
            <button
              id="btn-login"
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 active:scale-[0.99] transition-all flex items-center justify-center space-x-2 text-xs cursor-pointer group"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Đang xác thực thông tin...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  <span>Đăng nhập vào Hệ thống</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Chú thích thông tin & Bảo mật */}
        <div className="text-center mt-6 space-y-1.5">
          <div className="text-[11px] text-slate-500 flex items-center justify-center space-x-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            <span>Bảo mật chuẩn JWT • Xác thực phân quyền RBAC</span>
          </div>
          <p className="text-[10px] text-slate-400">
            Tài khoản nhân sự được cấp và quản lý nội bộ bởi Quản lý kho
          </p>
        </div>
      </div>
    </div>
  );
}
