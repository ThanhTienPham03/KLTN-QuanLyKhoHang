# Hướng dẫn Deploy TechWMS Pro bằng Docker

Hệ thống gồm 4 container chạy trên network nội bộ `techwms-network`:
- `techwms-mysql` (`mysql:8.0`): Database `quanlykhohang` (tự động khởi tạo từ `schema_erd.sql` & `data_erd.sql`).
- `techwms-backend` (Spring Boot 3 / Java 21): REST API & WebSocket (`/api/ws/events`).
- `techwms-frontend` (React + Vite + Nginx): Giao diện Web và reverse proxy `/api/` sang `backend:8080`.
- `techwms-mobile` (Expo Metro Dev Server): Phục vụ bundle cho app **Expo Go** trên điện thoại và tự động trỏ API về Backend Docker (`EXPO_PUBLIC_API_PORT`).

## 1. Cấu hình Port (`.env`)

Mặc định đang dùng port không xung đột với môi trường dev local:
- **Web Frontend**: `http://techwms.localhost:3001` (hoặc `http://localhost:3001`, `WEB_PORT=3001`)
- **Backend API & Swagger**: `http://techwms.localhost:8088/api/swagger-ui.html` (`BACKEND_PORT=8088`)
- **Expo Mobile (Metro)**: `exp://<LAN_IP>:8082` (`EXPO_PORT=8082`, `LAN_IP=192.168.1.165`)
- **MySQL**: `localhost:3307` (`MYSQL_PORT=3307`)

> Nếu muốn dùng port chuẩn (`80`/`3000`, `8080`, `3306`), hãy tắt các service local đang chiếm port rồi sửa `WEB_PORT`, `BACKEND_PORT`, `MYSQL_PORT` trong file `.env` ở thư mục gốc.

## 2. Các lệnh Docker thường dùng

```bash
# Build và khởi động toàn bộ hệ thống (chạy ngầm)
docker compose up -d --build

# Xem trạng thái các container
docker compose ps

# Xem log realtime
docker compose logs -f
docker compose logs -f backend

# Dừng hệ thống (giữ lại dữ liệu DB trong volume mysql_data)
docker compose down

# Dừng và xóa toàn bộ dữ liệu DB để khởi tạo lại từ đầu
docker compose down -v
```

## 3. Tài khoản đăng nhập mặc định
- **Quản lý kho**: `admin@techwms.vn` / `123456`
- **Nhân viên kho**: `nhanvien@techwms.vn` / `123456`

## 4. Kết nối App Mobile (Expo Go)
- Điện thoại và máy tính cần chung mạng Wi-Fi; nếu đổi Wi-Fi, cập nhật `LAN_IP` trong `.env` rồi chạy `docker compose up -d mobile`.
- Xem mã QR trong log để quét bằng **Expo Go** (Android) hoặc Camera (iOS):
  ```bash
  docker compose logs -f mobile
  ```
- Hoặc nhập trực tiếp link `exp://<LAN_IP>:8082` vào **Expo Go**. App sẽ tự động kết nối tới Backend Docker qua `http://<LAN_IP>:8088/api`.
