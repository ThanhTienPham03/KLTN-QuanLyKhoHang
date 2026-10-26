package fit.iuh.edu.vn.QuanLyKhoHang.enums;

public enum ReceiptStatus {
    CHO_DUYET,       // Chờ duyệt số lượng / kế hoạch ban đầu (Bước 1)
    CHO_NHAP_IMEI,   // Quản lý đã duyệt, chờ nhân viên kiểm đếm & nạp Serial/IMEI thực tế (Bước 2 -> 3)
    DA_DUYET,        // Đã hoàn tất nhập kho / xuất kho (Bước 4: Tồn kho đã tăng/giảm thành công)
    TU_CHOI          // Từ chối / Hủy phiếu
}
