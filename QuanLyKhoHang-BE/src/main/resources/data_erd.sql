-- ====================================================================
-- SAMPLE DATA INITIALIZATION FOR ERD SCHEMA (TechWMS Pro)
-- ====================================================================

SET NAMES utf8mb4;

-- 1. EMPLOYEES (Password for all: 123456)
INSERT INTO employees (employee_id, employee_code, full_name, email, password_hash, role, is_active, created_at) VALUES
(1, 'EMP001', 'Quản Trị Viên Kho', 'admin@techwms.vn', '$2a$10$yMPUEfwW9jsXS50tdjuSMOvi3MpnFZOstzC2MSLmsRAdwtJvZ1CyO', 'QUAN_LY_KHO', TRUE, NOW()),
(2, 'EMP002', 'Nguyễn Văn Kho', 'nhanvien@techwms.vn', '$2a$10$jrbOKnTlynYM4psswLWSrexUtte30sV/o07yxOzyhmeHHBMi86OF.', 'NHAN_VIEN_KHO', TRUE, NOW())
ON DUPLICATE KEY UPDATE full_name=VALUES(full_name);

-- 2. SUPPLIERS (5 Nhà cung cấp chính hãng hàng đầu Việt Nam)
INSERT INTO suppliers (supplier_id, supplier_code, supplier_name, phone, email, address, is_active) VALUES
(1, 'NCC-APPLE', 'Apple Authorized Distributor VN', '02838229999', 'b2b@apple.vn', 'Deutsches Haus, 33 Lê Duẩn, Bến Nghé, Quận 1, TP. Hồ Chí Minh', TRUE),
(2, 'NCC-SAMS', 'Samsung Electronics Vietnam', '02838228888', 'b2b@samsung.vn', 'Lô I-1, Đường D1, Khu Công Nghệ Cao, TP. Thủ Đức, TP. Hồ Chí Minh', TRUE),
(3, 'NCC-FPT', 'Synnex FPT Distribution', '02473006666', 'sales@fpt.vn', 'Tòa nhà FPT, Phố Duy Tân, Dịch Vọng Hậu, Cầu Giấy, Hà Nội', TRUE),
(4, 'NCC-DGW', 'Digiworld Corporation (DGW)', '02839290059', 'contact@dgw.com.vn', 'Tòa nhà DGW, 195 Cô Bắc, P. Cô Giang, Quận 1, TP. Hồ Chí Minh', TRUE),
(5, 'NCC-VIETTEL', 'Viettel Commerce - B2B', '02462777788', 'b2b@viettel.vn', 'Tòa nhà The Light, Phố Tố Hữu, Nam Từ Liêm, Hà Nội', TRUE)
ON DUPLICATE KEY UPDATE supplier_name=VALUES(supplier_name), phone=VALUES(phone), address=VALUES(address);

-- 3. CATEGORIES (5 Danh mục sản phẩm công nghệ)
INSERT INTO categories (category_id, category_code, category_name, description, is_active) VALUES
(1, 'CAT-PHONE', 'Điện Thoại Di Động', 'Smartphone cao cấp & flagship: Apple iPhone, Samsung Galaxy, Xiaomi', TRUE),
(2, 'CAT-LAPTOP', 'Máy Tính Xách Tay', 'Laptop doanh nhân, gaming & đồ họa: MacBook, Dell XPS, ThinkPad', TRUE),
(3, 'CAT-TABLET', 'Máy Tính Bảng', 'iPad Pro, iPad Air, Galaxy Tab và máy tính bảng chuyên dụng', TRUE),
(4, 'CAT-ACCESS', 'Phụ Kiện Điện Tử', 'Củ sạc GaN, cáp sạc USB-C/Lightning, tai nghe, pin dự phòng', TRUE),
(5, 'CAT-WEARABLE', 'Thiết Bị Đeo & Smartwatch', 'Đồng hồ thông minh Apple Watch, Galaxy Watch, Garmin, smartband', TRUE)
ON DUPLICATE KEY UPDATE category_name=VALUES(category_name), description=VALUES(description);

-- 4. PRODUCTS (Sản phẩm tiêu biểu tương ứng với 5 danh mục)
INSERT INTO products (product_id, product_code, product_name, category_id, unit, tracking_type, unit_price, barcode, is_active, stock, created_at) VALUES
(1, 'PRD-IP16PM', 'iPhone 16 Pro Max 256GB Titan Sa Mạc', 1, 'Cái', 'SERIAL', 32500000.00, '8806091234501', TRUE, 5, NOW()),
(2, 'PRD-S24U', 'Samsung Galaxy S24 Ultra 512GB Gray', 1, 'Cái', 'SERIAL', 29500000.00, '8806091234502', TRUE, 4, NOW()),
(3, 'PRD-MBP14', 'MacBook Pro 14 M3 Pro 18GB/512GB Space Black', 2, 'Cái', 'SERIAL', 47990000.00, '8806091234503', TRUE, 3, NOW()),
(4, 'PRD-IPADM4', 'iPad Pro 11-inch M4 WiFi 256GB Silver', 3, 'Cái', 'SERIAL', 25490000.00, '8806091234504', TRUE, 6, NOW()),
(5, 'PRD-AWS10', 'Apple Watch Series 10 46mm GPS Midnight', 5, 'Cái', 'SERIAL', 11290000.00, '8806091234505', TRUE, 8, NOW()),
(6, 'PRD-CAP-TYPEC', 'Cáp Sạc Nhanh C to C 60W Dù Siêu Bền', 4, 'Sợi', 'QUANTITY', 150000.00, '8806091234506', TRUE, 50, NOW()),
(7, 'PRD-WH1000XM5', 'Tai nghe chống ồn Sony WH-1000XM5 Black', 4, 'Cái', 'QUANTITY', 6790000.00, '8806091234507', TRUE, 12, NOW())
ON DUPLICATE KEY UPDATE product_name=VALUES(product_name), unit_price=VALUES(unit_price), stock=VALUES(stock);

-- 5. PRODUCT SERIALS (Cho các sản phẩm đang có sẵn trong kho)
INSERT INTO product_serials (product_id, serial_number, barcode, status, created_at) VALUES
(1, 'SN-IP16PM-001', 'SN-IP16PM-001', 'IN_STOCK', NOW()),
(1, 'SN-IP16PM-002', 'SN-IP16PM-002', 'IN_STOCK', NOW()),
(1, 'SN-IP16PM-003', 'SN-IP16PM-003', 'IN_STOCK', NOW()),
(1, 'SN-IP16PM-004', 'SN-IP16PM-004', 'IN_STOCK', NOW()),
(1, 'SN-IP16PM-005', 'SN-IP16PM-005', 'IN_STOCK', NOW()),
(2, 'SN-S24U-001', 'SN-S24U-001', 'IN_STOCK', NOW()),
(2, 'SN-S24U-002', 'SN-S24U-002', 'IN_STOCK', NOW()),
(2, 'SN-S24U-003', 'SN-S24U-003', 'IN_STOCK', NOW()),
(2, 'SN-S24U-004', 'SN-S24U-004', 'IN_STOCK', NOW()),
(3, 'SN-MBM3-001', 'SN-MBM3-001', 'IN_STOCK', NOW()),
(3, 'SN-MBM3-002', 'SN-MBM3-002', 'IN_STOCK', NOW()),
(3, 'SN-MBM3-003', 'SN-MBM3-003', 'IN_STOCK', NOW()),
(4, 'SN-IPAD-001', 'SN-IPAD-001', 'IN_STOCK', NOW()),
(4, 'SN-IPAD-002', 'SN-IPAD-002', 'IN_STOCK', NOW()),
(5, 'SN-AWS10-001', 'SN-AWS10-001', 'IN_STOCK', NOW()),
(5, 'SN-AWS10-002', 'SN-AWS10-002', 'IN_STOCK', NOW())
ON DUPLICATE KEY UPDATE status=VALUES(status);
