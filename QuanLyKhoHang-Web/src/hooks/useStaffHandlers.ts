import { useApp } from '../context/AppContext';

export interface UseStaffHandlersProps {
  showAlert: (msg: string) => void;
}

export interface StaffDataInput {
  username: string;
  password?: string;
  fullName: string;
  email: string;
  role: string;
  [key: string]: any;
}

/**
 * Hook tập trung logic quản lý nhân viên và thao tác tài khoản.
 */
export function useStaffHandlers({ showAlert }: UseStaffHandlersProps) {
  const {
    toggleUserActive,
    createUser,
    login,
    isManager,
  } = useApp();

  const toggleStaffStatus = async (id: number | string) => {
    try {
      await toggleUserActive(id);
      showAlert(`Đã cập nhật trạng thái nhân viên ID #${id}.`);
    } catch (err: any) {
      showAlert(`Lỗi cập nhật nhân viên: ${err?.message || 'Có lỗi xảy ra'}`);
    }
  };

  const handleCreateStaff = async (staffData: StaffDataInput) => {
    try {
      await createUser({
        username: staffData.username,
        password: staffData.password || '123456',
        fullName: staffData.fullName,
        email: staffData.email,
        role: staffData.role === 'Quản lý kho' ? 'QUAN_LY_KHO' : 'NHAN_VIEN_KHO',
        active: true,
      });
      showAlert(`Đã tạo tài khoản nhân viên "${staffData.fullName}" thành công!`);
    } catch (err: any) {
      showAlert(`Lỗi tạo nhân viên: ${err?.message || 'Có lỗi xảy ra'}`);
    }
  };

  /**
   * Chuyển nhanh vai trò Quản lý ↔ Nhân viên để kiểm thử phân quyền.
   * Chỉ dùng trong môi trường development.
   */
  const handleQuickToggleRole = async () => {
    const [targetUser, targetPass] = isManager
      ? ['nhanvien@techwms.vn', '123456']
      : ['admin@techwms.vn', '123456'];
    try {
      await login(targetUser, targetPass);
    } catch {
      // Thử với username ngắn (không có domain)
      const shortUser = targetUser.split('@')[0];
      try {
        await login(shortUser, targetPass);
      } catch (err: any) {
        showAlert(`Lỗi chuyển tài khoản: ${err?.message || 'Có lỗi xảy ra'}`);
      }
    }
  };

  return {
    toggleStaffStatus,
    handleCreateStaff,
    handleQuickToggleRole,
  };
}
