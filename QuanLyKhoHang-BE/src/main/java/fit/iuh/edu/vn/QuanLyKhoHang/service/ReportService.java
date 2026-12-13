package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.AccountingNxtReportDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.DashboardStatsDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.InventoryReportDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private final ProductRepository productRepository;
    private final GoodsReceiptRepository goodsReceiptRepository;
    private final GoodsIssueRepository goodsIssueRepository;
    private final SupplierRepository supplierRepository;
    private final EmployeeRepository employeeRepository;
    private final InventoryValuationService inventoryValuationService;

    public ReportService(ProductRepository productRepository,
                          GoodsReceiptRepository goodsReceiptRepository,
                          GoodsIssueRepository goodsIssueRepository,
                          SupplierRepository supplierRepository,
                          EmployeeRepository employeeRepository,
                          InventoryValuationService inventoryValuationService) {
        this.productRepository = productRepository;
        this.goodsReceiptRepository = goodsReceiptRepository;
        this.goodsIssueRepository = goodsIssueRepository;
        this.supplierRepository = supplierRepository;
        this.employeeRepository = employeeRepository;
        this.inventoryValuationService = inventoryValuationService;
    }

    public AccountingNxtReportDTO getAccountingNxtReport(Integer year, Integer month) {
        LocalDate now = LocalDate.now();
        int targetYear = year != null ? year : now.getYear();
        int targetMonth = month != null ? month : now.getMonthValue();
        return inventoryValuationService.calculateAccountingNxt(targetYear, targetMonth, true);
    }

    /**
     * Tính toán Dashboard Stats hoàn toàn qua DB-level aggregate queries.
     * Tránh load toàn bộ entity vào memory chỉ để đếm/tính tổng (N+1 anti-pattern).
     */
    public DashboardStatsDTO getDashboardStats() {
        long totalProducts = productRepository.count();
        long lowStockCount = productRepository.countByStockLessThanEqualAndActiveTrue(10);
        long totalStock = productRepository.sumTotalStock();
        long outOfStockCount = productRepository.countOutOfStock();
        BigDecimal totalInventoryValue = productRepository.sumTotalInventoryValue();

        // COUNT trực tiếp trong DB — không tải list entity về Java
        long pendingReceipts = goodsReceiptRepository.countByStatusIn(
                List.of(ReceiptStatus.CHO_DUYET, ReceiptStatus.CHO_NHAP_IMEI));
        long pendingIssues = goodsIssueRepository.countByStatus(ReceiptStatus.CHO_DUYET);

        long totalSuppliers = supplierRepository.count();
        long totalEmployees = employeeRepository.count();

        LocalDateTime startOfMonth = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        LocalDateTime endOfMonth = startOfMonth.plusMonths(1);

        long monthImportCount = goodsReceiptRepository.countByStatusAndDateRange(
                ReceiptStatus.DA_DUYET, startOfMonth, endOfMonth);
        long monthExportCount = goodsIssueRepository.countByStatusAndDateRange(
                ReceiptStatus.DA_DUYET, startOfMonth, endOfMonth);

        // SUM aggregate trực tiếp trong DB theo kỳ tháng hiện tại
        BigDecimal monthImportTotal = goodsReceiptRepository.sumLineTotalByStatusAndDateRange(
                ReceiptStatus.DA_DUYET, startOfMonth, endOfMonth);
        BigDecimal monthExportTotal = goodsIssueRepository.sumLineTotalByStatusAndDateRange(
                ReceiptStatus.DA_DUYET, startOfMonth, endOfMonth);

        return DashboardStatsDTO.builder()
                .totalProducts(totalProducts)
                .totalStock(totalStock)
                .lowStockCount(lowStockCount)
                .outOfStockCount(outOfStockCount)
                .totalInventoryValue(totalInventoryValue != null ? totalInventoryValue : BigDecimal.ZERO)
                .pendingApprovalCount(pendingReceipts + pendingIssues)
                .totalSuppliers(totalSuppliers)
                .totalUsers(totalEmployees)
                .monthImportTotal(monthImportTotal != null ? monthImportTotal : BigDecimal.ZERO)
                .monthExportTotal(monthExportTotal != null ? monthExportTotal : BigDecimal.ZERO)
                .monthImportCount((int) monthImportCount)
                .monthExportCount((int) monthExportCount)
                .build();
    }

    public List<InventoryReportDTO> getInventoryReport() {
        List<Product> products = productRepository.findAllWithCategory();
        List<InventoryReportDTO> report = new ArrayList<>(products.size());

        for (Product p : products) {
            BigDecimal price = p.getUnitPrice() != null ? p.getUnitPrice() : BigDecimal.ZERO;
            int stock = p.getStock() != null ? p.getStock() : 0;
            BigDecimal totalValue = price.multiply(BigDecimal.valueOf(stock));

            report.add(InventoryReportDTO.builder()
                    .productId(p.getId())
                    .sku(p.getProductCode())
                    .name(p.getProductName())
                    .categoryName(p.getCategory() != null ? p.getCategory().getCategoryName() : "")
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
