import React from 'react';
import { Lock, Unlock, ArrowLeftRight, Calendar, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { User } from '../types';
import PageBanner from '../components/PageBanner';

interface MonthLockPageProps {
  isMonthLocked: boolean;
  setIsMonthLocked?: (locked: boolean) => void;
  onToggleMonthLock?: () => Promise<void> | void;
  onToggleLock?: () => Promise<void> | void;
  showAlert: (msg: string) => void;
  isManager?: boolean;
  currentUser?: User | null;
  onSwitchRole?: () => void;
  onGoHome?: () => void;
}

export default function MonthLockPage({
  isMonthLocked,
  setIsMonthLocked,
  onToggleMonthLock,
  onToggleLock,
  showAlert,
  isManager = true,
  currentUser,
  onSwitchRole,
  onGoHome,
}: MonthLockPageProps) {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  if (!isManager) {
    return (
      <div className="bg-white rounded-2xl p-10 max-w-xl mx-auto mt-8 shadow-sm border border-slate-200 text-center space-y-4">
        <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto border border-amber-200">
          <Lock className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-slate-800">Giới hạn quyền chốt sổ</h3>
          <p className="text-xs text-amber-600 font-semibold mt-1">Yêu cầu quyền: Quản lý kho</p>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Bạn đang đăng nhập với vai trò <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">{currentUser?.role}</span> ({currentUser?.fullName || currentUser?.name}).
          Thao tác <b>Khóa / Mở chốt sổ kho</b> chỉ có <b>Quản lý kho</b> mới được phép thực hiện để bảo vệ số liệu kế toán và kiểm toán.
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
    <div className="space-y-6">
      {/* Hero Banner Chuyên Nghiệp */}
      <PageBanner
        badge="KẾ TOÁN & KIỂM SOÁT • ĐÓNG BĂNG DỮ LIỆU"
        badgeDotColor={isMonthLocked ? 'bg-amber-400' : 'bg-emerald-400'}
        title="Chốt Sổ Tồn Kho Theo Kỳ Kế Toán"
        icon={isMonthLocked ? Lock : Unlock}
        iconGradient={isMonthLocked ? 'from-amber-600 via-orange-600 to-amber-500' : 'from-blue-600 via-indigo-600 to-blue-500'}
        stats={[
          { label: 'Kỳ kế toán', value: `Tháng ${currentMonth}/${currentYear}`, icon: Calendar, color: 'blue' },
          { label: 'Trạng thái sổ', value: isMonthLocked ? 'ĐÃ KHÓA SỔ' : 'ĐANG MỞ SỔ', icon: isMonthLocked ? Lock : CheckCircle2, color: isMonthLocked ? 'amber' : 'emerald' },
        ]}
      />

      <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-lg flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center">
            {isMonthLocked ? <Lock className="w-6 h-6" /> : <Unlock className="w-6 h-6" />}
          </div>
          <div>
            <h3 className="text-lg font-bold">
              Chốt sổ tồn kho kỳ tháng {currentMonth}/{currentYear} ({isMonthLocked ? 'ĐÃ KHÓA SỔ' : 'ĐANG MỞ SỔ'})
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Khóa / Mở tháng trong Database. Ngăn chặn chỉnh sửa phiếu trái phép khi kế toán kiểm toán.
            </p>
          </div>
        </div>
        <button
          onClick={async () => {
            const toggleFn = onToggleLock || onToggleMonthLock;
            if (toggleFn) {
              await toggleFn();
            } else if (setIsMonthLocked) {
              const nextLock = !isMonthLocked;
              setIsMonthLocked(nextLock);
              showAlert(nextLock ? `Đã khóa sổ tháng ${currentMonth}/${currentYear} thành công!` : `Đã mở khóa sổ tháng ${currentMonth}/${currentYear}!`);
            }
          }}
          className={`font-bold px-5 py-2.5 rounded-xl text-sm transition-all shadow-lg cursor-pointer ${
            isMonthLocked
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
          }`}
        >
          {isMonthLocked ? 'Mở khóa sổ tháng này' : 'Khóa sổ tháng này'}
        </button>
      </div>
    </div>
  );
}
