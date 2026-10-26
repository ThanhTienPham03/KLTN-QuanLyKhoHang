package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.DashboardStatsDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.InventoryReportDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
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

    public ReportService(ProductRepository productRepository,
                          GoodsReceiptRepository goodsReceiptRepository,
                          GoodsIssueRepository goodsIssueRepository,
                          SupplierRepository supplierRepository,
                          EmployeeRepository employeeRepository) {
        this.productRepository = productRepository;
        this.goodsReceiptRepository = goodsReceiptRepository;
        this.goodsIssueRepository = goodsIssueRepository;
        this.supplierRepository = supplierRepository;
        this.employeeRepository = employeeRepository;
    }

    public DashboardStatsDTO getDashboardStats() {
        long totalProducts = productRepository.count();
        long lowStockCount = productRepository.findLowStockProducts(10).size();
        long pendingReceipts = goodsReceiptRepository.findByStatusOrderByReceiptDateDesc(ReceiptStatus.CHO_DUYET).size()
                + goodsReceiptRepository.findByStatusOrderByReceiptDateDesc(ReceiptStatus.CHO_NHAP_IMEI).size();
        long pendingIssues = goodsIssueRepository.findByStatusOrderByIssueDateDesc(ReceiptStatus.CHO_DUYET).size();
        long totalSuppliers = supplierRepository.count();
        long totalEmployees = employeeRepository.count();

        List<GoodsReceipt> confirmedReceipts = goodsReceiptRepository.findByStatusOrderByReceiptDateDesc(ReceiptStatus.DA_DUYET);
        List<GoodsIssue> confirmedIssues = goodsIssueRepository.findByStatusOrderByIssueDateDesc(ReceiptStatus.DA_DUYET);

        BigDecimal monthImportTotal = BigDecimal.ZERO;
        for (GoodsReceipt r : confirmedReceipts) {
            if (r.getDetails() != null) {
                for (GoodsReceiptDetail d : r.getDetails()) {
                    if (d.getLineTotal() != null) {
                        monthImportTotal = monthImportTotal.add(d.getLineTotal());
                    }
                }
            }
        }

        BigDecimal monthExportTotal = BigDecimal.ZERO;
        for (GoodsIssue i : confirmedIssues) {
            if (i.getDetails() != null) {
                for (GoodsIssueDetail d : i.getDetails()) {
                    if (d.getLineTotal() != null) {
                        monthExportTotal = monthExportTotal.add(d.getLineTotal());
                    }
                }
            }
        }

        return DashboardStatsDTO.builder()
                .totalProducts(totalProducts)
                .lowStockCount(lowStockCount)
                .pendingApprovalCount(pendingReceipts + pendingIssues)
                .totalSuppliers(totalSuppliers)
                .totalUsers(totalEmployees)
                .monthImportTotal(monthImportTotal)
                .monthExportTotal(monthExportTotal)
                .monthImportCount(confirmedReceipts.size())
                .monthExportCount(confirmedIssues.size())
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
