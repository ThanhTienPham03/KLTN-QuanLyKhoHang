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

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final ReceiptRepository receiptRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           CategoryRepository categoryRepository,
                           SupplierRepository supplierRepository,
                           ProductRepository productRepository,
                           ReceiptRepository receiptRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.receiptRepository = receiptRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("Cơ sở dữ liệu đã có dữ liệu mẫu. Bỏ qua khởi tạo.");
            return;
        }

        log.info("Bắt đầu khởi tạo dữ liệu mẫu cho TechWMS Pro...");

        // 1. Tạo Users
        User admin = User.builder()
                .username("admin")
                .password(passwordEncoder.encode("123456"))
                .fullName("Trưởng Kho Nguyễn Văn Quản")
                .email("admin@techwms.vn")
                .role(Role.QUAN_LY_KHO)
                .active(true)
                .build();

        User staff = User.builder()
                .username("nhanvien")
                .password(passwordEncoder.encode("123456"))
                .fullName("Nhân Viên Trần Thị Kho")
                .email("nhanvien@techwms.vn")
                .role(Role.NHAN_VIEN_KHO)
                .active(true)
                .build();

        userRepository.saveAll(List.of(admin, staff));
        log.info("Đã tạo 2 tài khoản mẫu: admin/123456 (QUAN_LY_KHO) và nhanvien/123456 (NHAN_VIEN_KHO)");

        // 2. Tạo Danh mục sản phẩm
        Category cPhone = Category.builder().name("Điện thoại thông minh").description("Smartphone cao cấp & chính hãng").build();
        Category cLaptop = Category.builder().name("Laptop & Máy tính xách tay").description("Laptop văn phòng & gaming").build();
        Category cTablet = Category.builder().name("Máy tính bảng").description("iPad và máy tính bảng Android").build();
        Category cAccessory = Category.builder().name("Phụ kiện công nghệ").description("Tai nghe, sạc, cáp, ốp lưng").build();

        categoryRepository.saveAll(List.of(cPhone, cLaptop, cTablet, cAccessory));

        // 3. Tạo Nhà cung cấp
        Supplier s1 = Supplier.builder()
                .code("NCC-001")
                .name("Apple Authorized Distributor Vietnam")
                .phone("028.3822.9999")
                .address("Tòa nhà Bitexco, Q1, TP.HCM")
                .email("b2b@apple-vn.com")
                .taxCode("0301234567")
                .active(true)
                .build();

        Supplier s2 = Supplier.builder()
                .code("NCC-002")
                .name("Samsung Electronics Vietnam Distribution")
                .phone("028.3822.8888")
                .address("Khu Công Nghệ Cao, TP. Thủ Đức, TP.HCM")
                .email("contact@samsung-dist.vn")
                .taxCode("0307654321")
                .active(true)
                .build();

        Supplier s3 = Supplier.builder()
                .code("NCC-003")
                .name("Synnex FPT Distribution JSC")
                .phone("024.7300.6666")
                .address("Tòa nhà FPT, Cầu Giấy, Hà Nội")
                .email("sales@synnexfpt.com.vn")
                .taxCode("0101239876")
                .active(true)
                .build();

        supplierRepository.saveAll(List.of(s1, s2, s3));

        // 4. Tạo Sản phẩm ban đầu
        Product p1 = Product.builder()
                .sku("IPHONE-15-PM-256")
                .name("iPhone 15 Pro Max 256GB Titan Tự Nhiên")
                .category(cPhone)
                .requireImei(true)
                .stock(5)
                .importPrice(new BigDecimal("28500000"))
                .status(ProductStatus.DANG_BAN)
                .description("Flagship cao cấp của Apple năm 2023, chip A17 Pro")
                .build();

        Product p2 = Product.builder()
                .sku("S24-ULTRA-512")
                .name("Samsung Galaxy S24 Ultra 512GB Xám Titan")
                .category(cPhone)
                .requireImei(true)
                .stock(4)
                .importPrice(new BigDecimal("29000000"))
                .status(ProductStatus.DANG_BAN)
                .description("Flagship AI hàng đầu của Samsung, chip Snapdragon 8 Gen 3")
                .build();

        Product p3 = Product.builder()
                .sku("MACBOOK-PRO-14-M3")
                .name("MacBook Pro 14 M3 Pro 18GB/512GB Đen Không Gian")
                .category(cLaptop)
                .requireImei(true)
                .stock(3)
                .importPrice(new BigDecimal("48000000"))
                .status(ProductStatus.DANG_BAN)
                .description("Laptop chuyên nghiệp đồ họa & code, chip Apple M3 Pro")
                .build();

        Product p4 = Product.builder()
                .sku("SONY-WH1000XM5")
                .name("Tai nghe Sony WH-1000XM5 Chống Ồn Bạc")
                .category(cAccessory)
                .requireImei(false)
                .stock(12)
                .importPrice(new BigDecimal("6800000"))
                .status(ProductStatus.DANG_BAN)
                .description("Tai nghe over-ear chống ồn chủ động đỉnh cao")
                .build();

        productRepository.saveAll(List.of(p1, p2, p3, p4));

        // 5. Tạo Phiếu nhập kho mẫu đã duyệt với đầy đủ IMEI thực tế trong kho
        Receipt receipt1 = Receipt.builder()
                .code("PNK-202610-001")
                .type(ReceiptType.NHAP_KHO)
                .status(ReceiptStatus.DA_DUYET)
                .supplier(s1)
                .createdBy(staff)
                .approvedBy(admin)
                .approvedAt(LocalDateTime.now().minusDays(2))
                .note("Nhập kho lô hàng công nghệ đầu kỳ")
                .monthLocked(false)
                .details(new ArrayList<>())
                .build();

        // Chi tiết 1: iPhone 15 Pro Max (5 máy)
        ReceiptDetail rd1 = ReceiptDetail.builder()
                .receipt(receipt1)
                .product(p1)
                .quantity(5)
                .unitPrice(new BigDecimal("28500000"))
                .importedImeis(new ArrayList<>())
                .exportedImeis(new ArrayList<>())
                .build();
        for (int i = 1; i <= 5; i++) {
            rd1.getImportedImeis().add(ImeiSerial.builder()
                    .importDetail(rd1)
                    .product(p1)
                    .code(String.format("3589211029384%02d", i))
                    .status(ImeiStatus.IN_STOCK)
                    .build());
        }

        // Chi tiết 2: Galaxy S24 Ultra (4 máy)
        ReceiptDetail rd2 = ReceiptDetail.builder()
                .receipt(receipt1)
                .product(p2)
                .quantity(4)
                .unitPrice(new BigDecimal("29000000"))
                .importedImeis(new ArrayList<>())
                .exportedImeis(new ArrayList<>())
                .build();
        for (int i = 1; i <= 4; i++) {
            rd2.getImportedImeis().add(ImeiSerial.builder()
                    .importDetail(rd2)
                    .product(p2)
                    .code(String.format("8691020491823%02d", i))
                    .status(ImeiStatus.IN_STOCK)
                    .build());
        }

        // Chi tiết 3: MacBook Pro 14 M3 (3 máy)
        ReceiptDetail rd3 = ReceiptDetail.builder()
                .receipt(receipt1)
                .product(p3)
                .quantity(3)
                .unitPrice(new BigDecimal("48000000"))
                .importedImeis(new ArrayList<>())
                .exportedImeis(new ArrayList<>())
                .build();
        for (int i = 1; i <= 3; i++) {
            rd3.getImportedImeis().add(ImeiSerial.builder()
                    .importDetail(rd3)
                    .product(p3)
                    .code(String.format("C02G%04dMD6R", 1000 + i))
                    .status(ImeiStatus.IN_STOCK)
                    .build());
        }

        receipt1.getDetails().addAll(List.of(rd1, rd2, rd3));
        receiptRepository.save(receipt1);

        log.info("Hoàn tất nạp dữ liệu mẫu ban đầu cho TechWMS Pro với IMEI chuẩn trong kho!");
    }
}
