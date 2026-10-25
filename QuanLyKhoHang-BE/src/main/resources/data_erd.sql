-- ====================================================================
-- SAMPLE DATA INITIALIZATION FOR ERD SCHEMA
-- ====================================================================

SET NAMES utf8mb4;

-- 1. EMPLOYEES (Password for all: 123456)
INSERT INTO employees (employee_id, employee_code, full_name, email, password_hash, role, is_active, created_at) VALUES
(1, 'EMP001', 'Quản Trị Viên Kho', 'admin@techwms.vn', '$2a$10$yMPUEfwW9jsXS50tdjuSMOvi3MpnFZOstzC2MSLmsRAdwtJvZ1CyO', 'QUAN_LY_KHO', TRUE, NOW()),
(2, 'EMP002', 'Nguyễn Văn Kho', 'nhanvien@techwms.vn', '$2a$10$jrbOKnTlynYM4psswLWSrexUtte30sV/o07yxOzyhmeHHBMi86OF.', 'NHAN_VIEN_KHO', TRUE, NOW());

-- 2. SUPPLIERS
INSERT INTO suppliers (supplier_id, supplier_code, supplier_name, phone, email, address, is_active) VALUES
(1, 'NCC-APPLE', 'Apple Authorized Distributor VN', '0283899999', 'contact@appledistrib.vn', 'Quận 1, TP. Hồ Chí Minh', TRUE),
(2, 'NCC-SAMS', 'Samsung Electronics Vietnam', '0243988888', 'sales@samsungvn.com', 'KCN Yên Bình, Thái Nguyên', TRUE),
(3, 'NCC-XIAOMI', 'Xiaomi Vietnam Official Distributor', '0283777777', 'b2b@xiaomivn.com', 'Quận 7, TP. Hồ Chí Minh', TRUE);

-- 3. CATEGORIES
INSERT INTO categories (category_id, category_code, category_name, description, is_active) VALUES
(1, 'CAT-PHONE', 'Điện Thoại Di Động', 'Các dòng smartphone cao cấp và trung cấp', TRUE),
(2, 'CAT-LAPTOP', 'Máy Tính Xách Tay', 'Laptop gaming, văn phòng, đồ họa', TRUE),
(3, 'CAT-TABLET', 'Máy Tính Bảng', 'iPad, Galaxy Tab và phụ kiện', TRUE),
(4, 'CAT-ACCESS', 'Phụ Kiện Điện Tử', 'Tai nghe, cáp sạc, pin dự phòng', TRUE);

-- 4. PRODUCTS
INSERT INTO products (product_id, product_code, product_name, category_id, unit, tracking_type, unit_price, barcode, is_active, stock, created_at) VALUES
(1, 'PRD-IP15PM', 'iPhone 15 Pro Max 256GB Titan Tự Nhiên', 1, 'Cái', 'SERIAL', 29500000.00, '8806091234567', TRUE, 5, NOW()),
(2, 'PRD-S24U', 'Samsung Galaxy S24 Ultra 512GB Gray', 1, 'Cái', 'SERIAL', 27900000.00, '8806091234568', TRUE, 3, NOW()),
(3, 'PRD-MBA-M3', 'MacBook Air 13 inch M3 8GB/256GB Midnight', 2, 'Cái', 'SERIAL', 26000000.00, '8806091234569', TRUE, 2, NOW()),
(4, 'PRD-CAP-TYPEC', 'Cáp Sạc Nhanh C to C 60W Dù Siêu Bền', 4, 'Sợi', 'QUANTITY', 150000.00, '8806091234570', TRUE, 50, NOW());

-- 5. PRODUCT SERIALS (Cho các sản phẩm đang có sẵn trong kho)
INSERT INTO product_serials (product_id, serial_number, barcode, status, created_at) VALUES
(1, 'SN-IP15PM-001', 'SN-IP15PM-001', 'IN_STOCK', NOW()),
(1, 'SN-IP15PM-002', 'SN-IP15PM-002', 'IN_STOCK', NOW()),
(1, 'SN-IP15PM-003', 'SN-IP15PM-003', 'IN_STOCK', NOW()),
(1, 'SN-IP15PM-004', 'SN-IP15PM-004', 'IN_STOCK', NOW()),
(1, 'SN-IP15PM-005', 'SN-IP15PM-005', 'IN_STOCK', NOW()),
(2, 'SN-S24U-001', 'SN-S24U-001', 'IN_STOCK', NOW()),
(2, 'SN-S24U-002', 'SN-S24U-002', 'IN_STOCK', NOW()),
(2, 'SN-S24U-003', 'SN-S24U-003', 'IN_STOCK', NOW()),
(3, 'SN-MBM3-001', 'SN-MBM3-001', 'IN_STOCK', NOW()),
(3, 'SN-MBM3-002', 'SN-MBM3-002', 'IN_STOCK', NOW());
