# 📱 Smart Warehouse Mobile (React Native + Expo)

Ứng dụng di động dành cho Thủ kho và Nhân viên giao nhận trong hệ thống **Quản Lý Kho Hàng Thông Minh**, chuyên biệt cho nghiệp vụ quét mã QR kiện hàng NCC và quét mã vạch Serial/IMEI thiết bị điện tử.

---

## 🎯 Bám Sát Quy Trình 3 Bước Nghiệp Vụ Kho

```
┌────────────────────────┐      ┌────────────────────────┐      ┌─────────────────────────┐
│        BƯỚC 1          │      │        BƯỚC 2          │      │         BƯỚC 3          │
│ Khai báo hàng từ NCC   │ ───► │ Quản lý phê duyệt      │ ───► │ Thủ kho quét nạp mã     │
│ (Quét QR kiện hàng)    │      │ (Số lượng kiểm tra)    │      │ Serial/IMEI thực tế     │
└────────────────────────┘      └────────────────────────┘      └─────────────────────────┘
```

1. **Bước 1 - Khai báo hàng từ NCC**:
   - Khi xe hàng NCC (Apple VN, Samsung VN...) giao đến kho, trên thùng hàng dán tem **Mã QR Kiện Hàng (Packing List)**.
   - Nhân viên mở app ➔ Chọn **"Quét QR Kiện Hàng NCC"**.
   - Ứng dụng tự động bóc tách: Tên nhà cung cấp, Mã kiện PO, Danh sách sản phẩm (Mã SKU, Tên SP, Số lượng) và dải mã Serial/IMEI xuất xưởng.
   - Bấm **"Tạo Phiếu Nhập Mới"** để gửi chứng từ lên hệ thống.

2. **Bước 2 - Quản lý phê duyệt số lượng**:
   - Quản lý kho xem xét số lượng hàng khai báo, đối chiếu hợp đồng PO và duyệt phiếu trên Web.
   - Trạng thái phiếu chuyển thành `CHO_NHAP_IMEI` (Chờ nạp IMEI thực tế).

3. **Bước 3 - Thủ kho quét nạp mã Serial/IMEI thực tế**:
   - Thủ kho mở kiện hàng đối soát:
     + Cách A (Nhanh): Quét QR kiện hàng ➔ Chọn **"BƯỚC 3: Nạp Vào Phiếu Đã Duyệt"** ➔ Chọn phiếu nhập ➔ Toàn bộ mã IMEI tự động nạp thẳng vào kho.
     + Cách B (Kiểm tra từng hộp): Chọn **"Quét Barcode/IMEI Lẻ"** ➔ Hướng camera vào tem mã vạch từng hộp máy để kiểm tra đối soát 100% khớp thực tế.

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy Ứng Dụng

### 1. Cài đặt thư viện:
```bash
cd QuanLyKhoHang-Mobile
npm install
```

### 2. Chạy ứng dụng với Expo:
```bash
npm start
```

- **Trên Điện thoại thật**: Tải ứng dụng **Expo Go** (trên App Store hoặc Google Play), sau đó quét mã QR hiển thị trên màn hình terminal. *(Đảm bảo điện thoại và máy tính kết nối chung mạng WiFi)*.
- **Trên Android Emulator**: Nhấn phím `a` trên terminal.
- **Trên Trình duyệt Web**: Nhấn phím `w` trên terminal.

---

## ⚙️ Cấu Hình Kết Nối API Backend Spring Boot

Bấm vào biểu tượng **Bánh răng (Settings)** ở góc phải màn hình chính để cấu hình địa chỉ IP máy chủ:
- **Android Emulator**: `http://10.0.2.2:8080/api` (Mặc định)
- **Điện thoại thật (WiFi chung)**: `http://192.168.1.xxx:8080/api` (Thay `xxx` bằng IP LAN của máy tính chạy Spring Boot)
- **Web / iOS Simulator**: `http://localhost:8080/api`

---

## 🧪 Tính Năng Thử Nghiệm Mẫu (Demo Không Cần In Giấy)

Trong màn hình quét QR, hệ thống tích hợp sẵn nút thử nghiệm mẫu:
- 🍏 **Apple Vietnam**: Giao kiện hàng 5 chiếc iPhone 16 Pro 256GB kèm sẵn 5 mã IMEI + 3 iPad Pro M4 + 20 Củ sạc USB-C.
- 📱 **Samsung Vietnam**: Giao kiện hàng 4 chiếc Galaxy S24 Ultra 512GB kèm sẵn 4 mã IMEI + 3 Watch 7.

Giúp giảng viên và hội đồng nghiệm thu dễ dàng bấm kiểm thử ngay lập tức mà không cần in giấy tem QR!

