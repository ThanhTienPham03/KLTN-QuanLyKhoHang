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

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final EmployeeRepository employeeRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(EmployeeRepository employeeRepository,
                           CategoryRepository categoryRepository,
                           SupplierRepository supplierRepository,
                           ProductRepository productRepository,
                           PasswordEncoder passwordEncoder) {
        this.employeeRepository = employeeRepository;
        this.categoryRepository = categoryRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        log.info("Bắt đầu đồng bộ 5 danh mục và 5 nhà cung cấp thực tế vào Database MySQL...");

        // 1. Employees (Nếu chưa có bất kỳ nhân viên nào)
        try {
            if (employeeRepository.count() == 0) {
                employeeRepository.save(
                        Employee.builder()
                                .employeeCode("EMP001")
                                .fullName("Quản Trị Viên Kho")
                                .email("admin@techwms.vn")
                                .passwordHash(passwordEncoder.encode("123456"))
                                .role(Role.QUAN_LY_KHO)
                                .active(true)
                                .build()
                );
                employeeRepository.save(
                        Employee.builder()
                                .employeeCode("EMP002")
                                .fullName("Nguyễn Văn Kho")
                                .email("nhanvien@techwms.vn")
                                .passwordHash(passwordEncoder.encode("123456"))
                                .role(Role.NHAN_VIEN_KHO)
                                .active(true)
                                .build()
                );
                log.info("Đã tạo 2 tài khoản quản trị kho vào Database (admin@techwms.vn, nhanvien@techwms.vn)");
            }
        } catch (Exception e) {
            log.warn("Bỏ qua tạo tài khoản nhân viên mặc định: {}", e.getMessage());
        }

        // 2. Tạo 5 Danh mục sản phẩm (Categories) vào Database
        Category cPhone = seedCategory("CAT-PHONE", "Điện Thoại Di Động", "Smartphone cao cấp & flagship: Apple iPhone, Samsung Galaxy, Xiaomi");
        Category cLaptop = seedCategory("CAT-LAPTOP", "Máy Tính Xách Tay", "Laptop doanh nhân, gaming & đồ họa: MacBook, Dell XPS, ThinkPad");
        Category cTablet = seedCategory("CAT-TABLET", "Máy Tính Bảng", "iPad Pro, iPad Air, Galaxy Tab và máy tính bảng chuyên dụng");
        Category cAccessory = seedCategory("CAT-ACCESS", "Phụ Kiện Điện Tử", "Củ sạc GaN, cáp sạc USB-C/Lightning, tai nghe, pin dự phòng");
        Category cWearable = seedCategory("CAT-WEARABLE", "Thiết Bị Đeo & Smartwatch", "Đồng hồ thông minh Apple Watch, Galaxy Watch, Garmin, smartband");

        // 3. Tạo 5 Nhà cung cấp (Suppliers) vào Database
        seedSupplier("NCC-APPLE", "Apple Authorized Distributor VN", "02838229999", "b2b@apple.vn", "Deutsches Haus, 33 Lê Duẩn, Bến Nghé, Quận 1, TP. Hồ Chí Minh");
        seedSupplier("NCC-SAMS", "Samsung Electronics Vietnam", "02838228888", "b2b@samsung.vn", "Lô I-1, Đường D1, Khu Công Nghệ Cao, TP. Thủ Đức, TP. Hồ Chí Minh");
        seedSupplier("NCC-FPT", "Synnex FPT Distribution", "02473006666", "sales@fpt.vn", "Tòa nhà FPT, Phố Duy Tân, Dịch Vọng Hậu, Cầu Giấy, Hà Nội");
        seedSupplier("NCC-DGW", "Digiworld Corporation (DGW)", "02839290059", "contact@dgw.com.vn", "Tòa nhà DGW, 195 Cô Bắc, P. Cô Giang, Quận 1, TP. Hồ Chí Minh");
        seedSupplier("NCC-VIETTEL", "Viettel Commerce - B2B", "02462777788", "b2b@viettel.vn", "Tòa nhà The Light, Phố Tố Hữu, Nam Từ Liêm, Hà Nội");

        // 4. Tạo các sản phẩm thực tế vào Database nếu chưa có
        seedProduct("PRD-IP16PM", "iPhone 16 Pro Max 256GB Titan Sa Mạc", cPhone, "Cái", TrackingType.SERIAL, new BigDecimal("32500000"), "8806091234501", 5);
        seedProduct("PRD-S24U", "Samsung Galaxy S24 Ultra 512GB Gray", cPhone, "Cái", TrackingType.SERIAL, new BigDecimal("29500000"), "8806091234502", 4);
        seedProduct("PRD-MBP14", "MacBook Pro 14 M3 Pro 18GB/512GB Space Black", cLaptop, "Cái", TrackingType.SERIAL, new BigDecimal("47990000"), "8806091234503", 3);
        seedProduct("PRD-IPADM4", "iPad Pro 11-inch M4 WiFi 256GB Silver", cTablet, "Cái", TrackingType.SERIAL, new BigDecimal("25490000"), "8806091234504", 6);
        seedProduct("PRD-AWS10", "Apple Watch Series 10 46mm GPS Midnight", cWearable, "Cái", TrackingType.SERIAL, new BigDecimal("11290000"), "8806091234505", 8);
        seedProduct("PRD-CAP-TYPEC", "Cáp Sạc Nhanh C to C 60W Dù Siêu Bền", cAccessory, "Sợi", TrackingType.QUANTITY, new BigDecimal("150000"), "8806091234506", 50);
        seedProduct("PRD-WH1000XM5", "Tai nghe chống ồn Sony WH-1000XM5 Black", cAccessory, "Cái", TrackingType.QUANTITY, new BigDecimal("6790000"), "8806091234507", 12);

        // Đảm bảo phụ kiện như Tai nghe / Cáp sạc luôn là QUANTITY (không quản lý IMEI)
        productRepository.findByProductCode("PRD-WH1000XM5").ifPresent(p -> {
            if (p.getTrackingType() != TrackingType.QUANTITY) {
                p.setTrackingType(TrackingType.QUANTITY);
                productRepository.save(p);
            }
        });

        log.info("Hoàn tất nạp dữ liệu Database thực tế cho 5 Danh Mục và 5 Nhà Cung Cấp thành công!");
    }

    private Category seedCategory(String code, String name, String desc) {
        return categoryRepository.findByCategoryCode(code)
                .orElseGet(() -> {
                    try {
                        return categoryRepository.save(
                                Category.builder()
                                        .categoryCode(code)
                                        .categoryName(name)
                                        .description(desc)
                                        .active(true)
                                        .build()
                        );
                    } catch (Exception e) {
                        return categoryRepository.findByCategoryCode(code).orElse(null);
                    }
                });
    }

    private Supplier seedSupplier(String code, String name, String phone, String email, String address) {
        return supplierRepository.findBySupplierCode(code)
                .orElseGet(() -> {
                    try {
                        return supplierRepository.save(
                                Supplier.builder()
                                        .supplierCode(code)
                                        .supplierName(name)
                                        .phone(phone)
                                        .email(email)
                                        .address(address)
                                        .active(true)
                                        .build()
                        );
                    } catch (Exception e) {
                        return supplierRepository.findBySupplierCode(code).orElse(null);
                    }
                });
    }

    private void seedProduct(String code, String name, Category cat, String unit, TrackingType tracking, BigDecimal price, String barcode, int stock) {
        if (cat == null) return;
        boolean existsCode = productRepository.existsByProductCode(code);
        boolean existsBarcode = (barcode != null && !barcode.isEmpty()) && productRepository.existsByBarcode(barcode);

        if (!existsCode && !existsBarcode) {
            try {
                productRepository.save(
                        Product.builder()
                                .productCode(code)
                                .productName(name)
                                .category(cat)
                                .unit(unit)
                                .trackingType(tracking)
                                .unitPrice(price)
                                .barcode(barcode)
                                .active(true)
                                .stock(stock)
                                .build()
                );
            } catch (Exception e) {
                log.warn("Bỏ qua nạp sản phẩm {} do đã tồn tại mã/barcode trong DB: {}", code, e.getMessage());
            }
        }
    }
}
