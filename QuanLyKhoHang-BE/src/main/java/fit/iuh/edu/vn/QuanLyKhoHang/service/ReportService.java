package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.DashboardStatsDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.InventoryReportDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Product;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Receipt;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.ReceiptDetail;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.ProductRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.ReceiptRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.SupplierRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private final ProductRepository productRepository;
    private final ReceiptRepository receiptRepository;
    private final SupplierRepository supplierRepository;
    private final UserRepository userRepository;

    public ReportService(ProductRepository productRepository,
                         ReceiptRepository receiptRepository,
                         SupplierRepository supplierRepository,
                         UserRepository userRepository) {
        this.productRepository = productRepository;
        this.receiptRepository = receiptRepository;
        this.supplierRepository = supplierRepository;
        this.userRepository = userRepository;
    }

    public DashboardStatsDTO getDashboardStats() {
        LocalDate now = LocalDate.now();
        int year = now.getYear();
        int month = now.getMonthValue();

        long totalProducts = productRepository.count();
        long lowStockCount = productRepository.findLowStockProducts(10).size();
        long pendingApprovals = receiptRepository.countByStatus(ReceiptStatus.CHO_DUYET);
        long totalSuppliers = supplierRepository.count();
        long totalUsers = userRepository.count();

        List<Receipt> approvedThisMonth = receiptRepository.findApprovedByYearAndMonth(year, month);

        BigDecimal monthImportTotal = BigDecimal.ZERO;
        BigDecimal monthExportTotal = BigDecimal.ZERO;
        long monthImportCount = 0;
        long monthExportCount = 0;

        for (Receipt r : approvedThisMonth) {
            BigDecimal receiptTotal = BigDecimal.ZERO;
            if (r.getDetails() != null) {
                for (ReceiptDetail d : r.getDetails()) {
                    if (d.getUnitPrice() != null && d.getQuantity() != null) {
                        receiptTotal = receiptTotal.add(d.getUnitPrice().multiply(BigDecimal.valueOf(d.getQuantity())));
                    }
                }
            }

            if (r.getType() == ReceiptType.NHAP_KHO) {
                monthImportTotal = monthImportTotal.add(receiptTotal);
                monthImportCount++;
            } else if (r.getType() == ReceiptType.XUAT_KHO) {
                monthExportTotal = monthExportTotal.add(receiptTotal);
                monthExportCount++;
            }
        }

        return DashboardStatsDTO.builder()
                .totalProducts(totalProducts)
                .lowStockCount(lowStockCount)
                .pendingApprovalCount(pendingApprovals)
                .totalSuppliers(totalSuppliers)
                .totalUsers(totalUsers)
                .monthImportTotal(monthImportTotal)
                .monthExportTotal(monthExportTotal)
                .monthImportCount(monthImportCount)
                .monthExportCount(monthExportCount)
                .build();
    }

    public List<InventoryReportDTO> getInventoryReport() {
        List<Product> products = productRepository.findAllWithCategory();
        List<InventoryReportDTO> report = new ArrayList<>(products.size());

        for (Product p : products) {
            BigDecimal price = p.getImportPrice() != null ? p.getImportPrice() : BigDecimal.ZERO;
            int stock = p.getStock() != null ? p.getStock() : 0;
            BigDecimal totalValue = price.multiply(BigDecimal.valueOf(stock));

            report.add(InventoryReportDTO.builder()
                    .productId(p.getId())
                    .sku(p.getSku())
                    .name(p.getName())
                    .categoryName(p.getCategory() != null ? p.getCategory().getName() : "")
                    .stock(stock)
                    .importPrice(price)
                    .totalValue(totalValue)
                    .status(p.getStatus())
                    .lowStock(stock <= 10)
                    .build());
        }

        return report;
    }
}
