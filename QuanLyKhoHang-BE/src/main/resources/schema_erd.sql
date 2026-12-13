-- ====================================================================
-- DATABASE SCHEMA DEFINITION MATCHING ERD (TechWMS Pro)
-- ====================================================================

SET FOREIGN_KEY_CHECKS = 0;
SET NAMES utf8mb4;

DROP TABLE IF EXISTS inventory_transactions;
DROP TABLE IF EXISTS product_serials;
DROP TABLE IF EXISTS goods_issue_details;
DROP TABLE IF EXISTS goods_issues;
DROP TABLE IF EXISTS goods_receipt_details;
DROP TABLE IF EXISTS goods_receipts;
DROP TABLE IF EXISTS monthly_closing_details;
DROP TABLE IF EXISTS monthly_closings;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS suppliers;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS imei_serials;
DROP TABLE IF EXISTS receipt_details;
DROP TABLE IF EXISTS receipts;
DROP TABLE IF EXISTS month_locks;
DROP TABLE IF EXISTS users;

-- 1. SUPPLIER
CREATE TABLE suppliers (
    supplier_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    supplier_code VARCHAR(50) NOT NULL UNIQUE,
    supplier_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(100),
    address VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. EMPLOYEE
CREATE TABLE employees (
    employee_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_code VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. CATEGORY
CREATE TABLE categories (
    category_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    category_code VARCHAR(50) NOT NULL UNIQUE,
    category_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. PRODUCT
CREATE TABLE products (
    product_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_code VARCHAR(50) NOT NULL UNIQUE,
    product_name VARCHAR(255) NOT NULL,
    category_id BIGINT NOT NULL,
    unit VARCHAR(50) NOT NULL DEFAULT 'Cái',
    tracking_type VARCHAR(30) NOT NULL DEFAULT 'SERIAL',
    unit_price DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    barcode VARCHAR(100) UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    stock INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_product_category FOREIGN KEY (category_id) REFERENCES categories(category_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. GOODS_RECEIPT
CREATE TABLE goods_receipts (
    receipt_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    receipt_code VARCHAR(50) NOT NULL UNIQUE,
    supplier_id BIGINT NOT NULL,
    created_by BIGINT NOT NULL,
    confirmed_by BIGINT,
    status VARCHAR(30) NOT NULL DEFAULT 'CHO_DUYET',
    receipt_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    confirmed_at DATETIME,
    note TEXT,
    CONSTRAINT fk_receipt_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id),
    CONSTRAINT fk_receipt_created_by FOREIGN KEY (created_by) REFERENCES employees(employee_id),
    CONSTRAINT fk_receipt_confirmed_by FOREIGN KEY (confirmed_by) REFERENCES employees(employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. GOODS_RECEIPT_DETAIL
CREATE TABLE goods_receipt_details (
    receipt_detail_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    receipt_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    unit_cost DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    line_total DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_receipt_detail_receipt FOREIGN KEY (receipt_id) REFERENCES goods_receipts(receipt_id) ON DELETE CASCADE,
    CONSTRAINT fk_receipt_detail_product FOREIGN KEY (product_id) REFERENCES products(product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. GOODS_ISSUE
CREATE TABLE goods_issues (
    issue_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_code VARCHAR(50) NOT NULL UNIQUE,
    created_by BIGINT NOT NULL,
    confirmed_by BIGINT,
    recipient VARCHAR(150) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'CHO_DUYET',
    issue_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    confirmed_at DATETIME,
    note TEXT,
    CONSTRAINT fk_issue_created_by FOREIGN KEY (created_by) REFERENCES employees(employee_id),
    CONSTRAINT fk_issue_confirmed_by FOREIGN KEY (confirmed_by) REFERENCES employees(employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. GOODS_ISSUE_DETAIL
CREATE TABLE goods_issue_details (
    issue_detail_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    unit_cost DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    line_total DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_issue_detail_issue FOREIGN KEY (issue_id) REFERENCES goods_issues(issue_id) ON DELETE CASCADE,
    CONSTRAINT fk_issue_detail_product FOREIGN KEY (product_id) REFERENCES products(product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. PRODUCT_SERIAL
CREATE TABLE product_serials (
    serial_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    serial_number VARCHAR(100) NOT NULL UNIQUE,
    barcode VARCHAR(100),
    status VARCHAR(30) NOT NULL DEFAULT 'IN_STOCK',
    receipt_detail_id BIGINT,
    issue_detail_id BIGINT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_serial_product FOREIGN KEY (product_id) REFERENCES products(product_id),
    CONSTRAINT fk_serial_receipt_detail FOREIGN KEY (receipt_detail_id) REFERENCES goods_receipt_details(receipt_detail_id) ON DELETE SET NULL,
    CONSTRAINT fk_serial_issue_detail FOREIGN KEY (issue_detail_id) REFERENCES goods_issue_details(issue_detail_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. MONTHLY_CLOSING
CREATE TABLE monthly_closings (
    closing_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    closing_code VARCHAR(50) NOT NULL UNIQUE,
    closing_month INT NOT NULL,
    closing_year INT NOT NULL,
    closed_by BIGINT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'CLOSED',
    closed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    note TEXT,
    CONSTRAINT uq_monthly_closing_time UNIQUE (closing_year, closing_month),
    CONSTRAINT fk_closing_employee FOREIGN KEY (closed_by) REFERENCES employees(employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 11. MONTHLY_CLOSING_DETAIL
CREATE TABLE monthly_closing_details (
    closing_detail_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    closing_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    opening_quantity INT NOT NULL DEFAULT 0,
    opening_value DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_received INT NOT NULL DEFAULT 0,
    received_value DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_issued INT NOT NULL DEFAULT 0,
    issued_unit_cost DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    issued_value DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    closing_quantity INT NOT NULL DEFAULT 0,
    closing_value DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_closing_detail_closing FOREIGN KEY (closing_id) REFERENCES monthly_closings(closing_id) ON DELETE CASCADE,
    CONSTRAINT fk_closing_detail_product FOREIGN KEY (product_id) REFERENCES products(product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 12. INVENTORY_TRANSACTION
CREATE TABLE inventory_transactions (
    transaction_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    employee_id BIGINT NOT NULL,
    receipt_detail_id BIGINT,
    issue_detail_id BIGINT,
    serial_id BIGINT,
    transaction_type VARCHAR(30) NOT NULL,
    quantity_change INT NOT NULL,
    transaction_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reference_code VARCHAR(50),
    CONSTRAINT fk_trans_product FOREIGN KEY (product_id) REFERENCES products(product_id),
    CONSTRAINT fk_trans_employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id),
    CONSTRAINT fk_trans_receipt_detail FOREIGN KEY (receipt_detail_id) REFERENCES goods_receipt_details(receipt_detail_id) ON DELETE SET NULL,
    CONSTRAINT fk_trans_issue_detail FOREIGN KEY (issue_detail_id) REFERENCES goods_issue_details(issue_detail_id) ON DELETE SET NULL,
    CONSTRAINT fk_trans_serial FOREIGN KEY (serial_id) REFERENCES product_serials(serial_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Indexes for optimal performance
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_product_serials_product_status ON product_serials(product_id, status);
CREATE INDEX idx_inv_trans_product_date ON inventory_transactions(product_id, transaction_date);

SET FOREIGN_KEY_CHECKS = 1;
