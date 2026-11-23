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
    updateUser,
    deleteUser,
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
      const errorMsg = err?.message || 'Có lỗi xảy ra khi tạo nhân viên';
      showAlert(`Lỗi tạo nhân viên: ${errorMsg}`);
      throw err;
    }
  };

  const handleUpdateStaff = async (id: number | string, staffData: StaffDataInput) => {
    try {
      await updateUser(id, {
        username: staffData.username,
        password: staffData.password ? staffData.password.trim() : undefined,
        fullName: staffData.fullName,
        email: staffData.email,
        role: staffData.role === 'Quản lý kho' ? 'QUAN_LY_KHO' : 'NHAN_VIEN_KHO',
        active: staffData.active ?? true,
      });
      showAlert(`Đã cập nhật thông tin nhân viên "${staffData.fullName}" thành công!`);
    } catch (err: any) {
      const errorMsg = err?.message || 'Có lỗi xảy ra khi cập nhật nhân viên';
      showAlert(`Lỗi cập nhật nhân viên: ${errorMsg}`);
      throw err;
    }
  };

  const handleDeleteStaff = async (id: number | string, name?: string) => {
    try {
      await deleteUser(id);
      showAlert(`Đã xóa tài khoản nhân viên ${name ? `"${name}"` : ''} thành công!`);
    } catch (err: any) {
      const errorMsg = err?.message || 'Có lỗi xảy ra khi xóa tài khoản';
      showAlert(`Lỗi xóa nhân viên: ${errorMsg}`);
      throw err;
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
    handleUpdateStaff,
    handleDeleteStaff,
    handleQuickToggleRole,
  };
}
