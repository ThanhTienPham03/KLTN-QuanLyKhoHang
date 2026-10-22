package fit.iuh.edu.vn.QuanLyKhoHang.enums;

public enum ImeiStatus {
    PENDING_IN,   // Thiết bị trong phiếu nhập đang chờ duyệt
    IN_STOCK,     // Đang tồn trong kho, sẵn sàng xuất
    PENDING_OUT,  // Đã chọn vào phiếu xuất đang chờ duyệt (khóa tạm giữ chỗ)
    EXPORTED      // Đã xuất kho thành công
}
