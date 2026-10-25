package fit.iuh.edu.vn.QuanLyKhoHang.config;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.*;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final EmployeeRepository employeeRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final GoodsReceiptRepository goodsReceiptRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(EmployeeRepository employeeRepository,
                           CategoryRepository categoryRepository,
                           SupplierRepository supplierRepository,
                           ProductRepository productRepository,
                           GoodsReceiptRepository goodsReceiptRepository,
                           PasswordEncoder passwordEncoder) {
        this.employeeRepository = employeeRepository;
        this.categoryRepository = categoryRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.goodsReceiptRepository = goodsReceiptRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (employeeRepository.count() > 0) {
            log.info("Cơ sở dữ liệu ERD đã có dữ liệu mẫu. Bỏ qua khởi tạo.");
            return;
        }

        log.info("Bắt đầu khởi tạo dữ liệu mẫu theo ERD chuẩn...");

        // 1. Tạo Employees
        Employee admin = Employee.builder()
                .employeeCode("EMP001")
                .fullName("Trưởng Kho Nguyễn Văn Quản")
                .email("admin@techwms.vn")
                .passwordHash(passwordEncoder.encode("123456"))
                .role(Role.QUAN_LY_KHO)
                .active(true)
                .build();

        Employee staff = Employee.builder()
                .employeeCode("EMP002")
                .fullName("Nhân Viên Trần Thị Kho")
                .email("nhanvien@techwms.vn")
                .passwordHash(passwordEncoder.encode("123456"))
                .role(Role.NHAN_VIEN_KHO)
                .active(true)
                .build();

        employeeRepository.saveAll(List.of(admin, staff));

        // 2. Tạo Categories
        Category cPhone = Category.builder().categoryCode("CAT-001").categoryName("Điện thoại thông minh").description("Smartphone cao cấp").active(true).build();
        Category cLaptop = Category.builder().categoryCode("CAT-002").categoryName("Laptop & Máy tính xách tay").description("Laptop văn phòng").active(true).build();
        Category cTablet = Category.builder().categoryCode("CAT-003").categoryName("Máy tính bảng").description("iPad & Android Tab").active(true).build();
        Category cAccessory = Category.builder().categoryCode("CAT-004").categoryName("Phụ kiện công nghệ").description("Tai nghe, sạc cáp").active(true).build();

        categoryRepository.saveAll(List.of(cPhone, cLaptop, cTablet, cAccessory));

        // 3. Tạo Suppliers
        Supplier s1 = Supplier.builder().supplierCode("NCC-001").supplierName("Apple Vietnam Authorized").phone("02838229999").email("b2b@apple.vn").address("Q1, TP.HCM").active(true).build();
        Supplier s2 = Supplier.builder().supplierCode("NCC-002").supplierName("Samsung Electronics VN").phone("02838228888").email("b2b@samsung.vn").address("Khu CNC, TP. Thủ Đức").active(true).build();
        Supplier s3 = Supplier.builder().supplierCode("NCC-003").supplierName("Synnex FPT Distribution").phone("02473006666").email("sales@fpt.vn").address("Cầu Giấy, Hà Nội").active(true).build();

        supplierRepository.saveAll(List.of(s1, s2, s3));

        // 4. Tạo Products
        Product p1 = Product.builder().productCode("IP15-PM-256").productName("iPhone 15 Pro Max 256GB").category(cPhone).unit("Cái").trackingType(TrackingType.SERIAL).unitPrice(new BigDecimal("28500000")).barcode("8806091234567").active(true).stock(5).build();
        Product p2 = Product.builder().productCode("S24-ULTRA-512").productName("Samsung Galaxy S24 Ultra 512GB").category(cPhone).unit("Cái").trackingType(TrackingType.SERIAL).unitPrice(new BigDecimal("29000000")).barcode("8806091234568").active(true).stock(4).build();
        Product p3 = Product.builder().productCode("MBP-14-M3").productName("MacBook Pro 14 M3 Pro 512GB").category(cLaptop).unit("Cái").trackingType(TrackingType.SERIAL).unitPrice(new BigDecimal("48000000")).barcode("8806091234569").active(true).stock(3).build();
        Product p4 = Product.builder().productCode("WH-1000XM5").productName("Tai nghe Sony WH-1000XM5").category(cAccessory).unit("Cái").trackingType(TrackingType.QUANTITY).unitPrice(new BigDecimal("6800000")).barcode("8806091234570").active(true).stock(12).build();

        productRepository.saveAll(List.of(p1, p2, p3, p4));

        log.info("Hoàn tất nạp dữ liệu mẫu ban đầu theo ERD thành công!");
    }
}
