package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.AccountingNxtReportDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.AccountingNxtRowDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ClosingStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.Role;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.TransactionType;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class MonthlyClosingService {

    private final MonthlyClosingRepository monthlyClosingRepository;
    private final ProductRepository productRepository;
    private final InventoryTransactionRepository inventoryTransactionRepository;
    private final EmployeeRepository employeeRepository;
    private final WarehouseEventPublisher eventPublisher;
    private final InventoryValuationService inventoryValuationService;

    @Autowired
    public MonthlyClosingService(MonthlyClosingRepository monthlyClosingRepository,
            ProductRepository productRepository,
            EmployeeRepository employeeRepository,
            WarehouseEventPublisher eventPublisher,
            InventoryValuationService inventoryValuationService) {
        this.monthlyClosingRepository = monthlyClosingRepository;
        this.productRepository = productRepository;
        this.inventoryTransactionRepository = null;
        this.employeeRepository = employeeRepository;
        this.eventPublisher = eventPublisher;
        this.inventoryValuationService = inventoryValuationService;
    }

    public MonthlyClosingService(MonthlyClosingRepository monthlyClosingRepository,
            ProductRepository productRepository,
            InventoryTransactionRepository inventoryTransactionRepository,
            EmployeeRepository employeeRepository,
            WarehouseEventPublisher eventPublisher) {
        this.monthlyClosingRepository = monthlyClosingRepository;
        this.productRepository = productRepository;
        this.inventoryTransactionRepository = inventoryTransactionRepository;
        this.employeeRepository = employeeRepository;
        this.eventPublisher = eventPublisher;
        this.inventoryValuationService = null;
    }

    public List<MonthlyClosing> getAllClosings() {
        return monthlyClosingRepository.findAllWithClosedBy();
    }

    public Optional<MonthlyClosing> getClosing(Integer year, Integer month) {
        return monthlyClosingRepository.findByYearAndMonthWithDetails(year, month);
    }

    public boolean isMonthClosed(Integer year, Integer month) {
        return monthlyClosingRepository.existsByClosingYearAndClosingMonth(year, month);
    }

    @Transactional
    public MonthlyClosing closeMonth(Integer year, Integer month, String note, Employee closedBy) {
        if (year == null || year < 2000 || year > 2100 || month == null || month < 1 || month > 12) {
            throw new BadRequestException("Tháng hoặc năm chốt sổ không hợp lệ!");
        }
        if (monthlyClosingRepository.existsByClosingYearAndClosingMonth(year, month)) {
            throw new BadRequestException("Kỳ kho tháng " + month + "/" + year + " đã được chốt sổ trước đó!");
        }

        // Tìm nhân viên chốt sổ an toàn từ DB (tránh detached entity hoặc null)
        Employee actualClosedBy = null;
        if (closedBy != null && closedBy.getId() != null) {
            actualClosedBy = employeeRepository.findById(closedBy.getId()).orElse(null);
        } else if (closedBy != null && closedBy.getEmployeeCode() != null) {
            actualClosedBy = employeeRepository.findByEmployeeCode(closedBy.getEmployeeCode()).orElse(null);
        }
        if (actualClosedBy == null) {
            actualClosedBy = employeeRepository.findByRole(Role.QUAN_LY_KHO)
                    .stream().findFirst()
                    .orElseGet(() -> employeeRepository.findAll().stream().findFirst().orElse(null));
        }

        String closingCode = String.format("CLOSING-%04d%02d", year, month);

        MonthlyClosing closing = MonthlyClosing.builder()
                .closingCode(closingCode)
                .closingMonth(month)
                .closingYear(year)
                .closedBy(actualClosedBy)
                .status(ClosingStatus.CLOSED)
                .closedAt(LocalDateTime.now())
                .note(note)
                .details(new ArrayList<>())
                .build();

        if (inventoryValuationService != null) {
            AccountingNxtReportDTO report = inventoryValuationService.calculateAccountingNxt(year, month, false);
            Map<Long, Product> productMap = new HashMap<>();
            for (Product p : productRepository.findAll()) {
                productMap.put(p.getId(), p);
            }

            for (AccountingNxtRowDTO row : report.getRows()) {
                Product product = productMap.get(row.getProductId());
                if (product == null) continue;

                MonthlyClosingDetail detail = MonthlyClosingDetail.builder()
                        .monthlyClosing(closing)
                        .product(product)
                        .openingQuantity(row.getOpeningQuantity() != null ? row.getOpeningQuantity() : 0)
                        .openingValue(row.getOpeningValue() != null ? row.getOpeningValue() : BigDecimal.ZERO)
                        .totalReceived(row.getReceivedQuantity() != null ? row.getReceivedQuantity() : 0)
                        .receivedValue(row.getReceivedValue() != null ? row.getReceivedValue() : BigDecimal.ZERO)
                        .totalIssued(row.getIssuedQuantity() != null ? row.getIssuedQuantity() : 0)
                        .issuedUnitCost(row.getIssuedUnitCost() != null ? row.getIssuedUnitCost() : BigDecimal.ZERO)
                        .issuedValue(row.getIssuedValue() != null ? row.getIssuedValue() : BigDecimal.ZERO)
                        .closingQuantity(row.getClosingQuantity() != null ? row.getClosingQuantity() : 0)
                        .closingValue(row.getClosingValue() != null ? row.getClosingValue() : BigDecimal.ZERO)
                        .build();

                closing.getDetails().add(detail);
            }
        } else {
            populateDetailsLegacy(closing, year, month);
        }

        MonthlyClosing saved = monthlyClosingRepository.save(closing);
        eventPublisher.publish(
                "MONTH_LOCKED",
                "MONTH_LOCK",
                saved.getId(),
                saved.getClosingCode(),
                "CLOSED",
                "Kỳ kho tháng " + month + "/" + year + " đã được KHÓA SỔ",
                actualClosedBy
        );
        return saved;
    }

    private void populateDetailsLegacy(MonthlyClosing closing, Integer year, Integer month) {
        LocalDateTime startDate = LocalDateTime.of(year, month, 1, 0, 0, 0);
        LocalDateTime endDate = startDate.plusMonths(1);
        int prevMonth = (month == 1) ? 12 : month - 1;
        int prevYear = (month == 1) ? year - 1 : year;
        Optional<MonthlyClosing> prevClosingOpt = monthlyClosingRepository.findByYearAndMonthWithDetails(prevYear, prevMonth);
        Map<Long, Integer> prevOpeningMap = new HashMap<>();
        if (prevClosingOpt.isPresent()) {
            for (MonthlyClosingDetail prevDetail : prevClosingOpt.get().getDetails()) {
                prevOpeningMap.put(prevDetail.getProduct().getId(), prevDetail.getClosingQuantity());
            }
        }
        List<Product> products = productRepository.findAll();
        Map<Long, Integer> receivedMap = toQuantityMap(
                inventoryTransactionRepository.sumQuantityGroupedByProductAndTypeAndDateRange(
                        TransactionType.RECEIPT, startDate, endDate));
        Map<Long, Integer> issuedMap = toQuantityMap(
                inventoryTransactionRepository.sumQuantityGroupedByProductAndTypeAndDateRange(
                        TransactionType.ISSUE, startDate, endDate));

        LocalDateTime nowEnd = LocalDateTime.now().plusSeconds(1);
        Map<Long, Integer> receivedSinceStartMap = Collections.emptyMap();
        Map<Long, Integer> issuedSinceStartMap = Collections.emptyMap();
        if (prevClosingOpt.isEmpty() && nowEnd.isAfter(startDate)) {
            receivedSinceStartMap = toQuantityMap(
                    inventoryTransactionRepository.sumQuantityGroupedByProductAndTypeAndDateRange(
                            TransactionType.RECEIPT, startDate, nowEnd));
            issuedSinceStartMap = toQuantityMap(
                    inventoryTransactionRepository.sumQuantityGroupedByProductAndTypeAndDateRange(
                            TransactionType.ISSUE, startDate, nowEnd));
        }

        for (Product product : products) {
            int totalReceived = receivedMap.getOrDefault(product.getId(), 0);
            int totalIssued = issuedMap.getOrDefault(product.getId(), 0);
            int openingQty = prevClosingOpt.isPresent()
                    ? prevOpeningMap.getOrDefault(product.getId(), 0)
                    : Math.max(0, (product.getStock() != null ? product.getStock() : 0)
                            - receivedSinceStartMap.getOrDefault(product.getId(), 0)
                            + issuedSinceStartMap.getOrDefault(product.getId(), 0));
            int closingQty = openingQty + totalReceived - totalIssued;
            BigDecimal unitPrice = product.getUnitPrice() != null ? product.getUnitPrice() : BigDecimal.ZERO;
            BigDecimal closingValue = unitPrice.multiply(BigDecimal.valueOf(closingQty));

            closing.getDetails().add(MonthlyClosingDetail.builder()
                    .monthlyClosing(closing)
                    .product(product)
                    .openingQuantity(openingQty)
                    .openingValue(unitPrice.multiply(BigDecimal.valueOf(openingQty)))
                    .totalReceived(totalReceived)
                    .receivedValue(unitPrice.multiply(BigDecimal.valueOf(totalReceived)))
                    .totalIssued(totalIssued)
                    .issuedUnitCost(unitPrice)
                    .issuedValue(unitPrice.multiply(BigDecimal.valueOf(totalIssued)))
                    .closingQuantity(closingQty)
                    .closingValue(closingValue)
                    .build());
        }
    }

    private Map<Long, Integer> toQuantityMap(List<Object[]> rows) {
        Map<Long, Integer> map = new HashMap<>();
        if (rows != null) {
            for (Object[] row : rows) {
                if (row != null && row.length >= 2 && row[0] instanceof Long productId && row[1] instanceof Number num) {
                    map.put(productId, Math.abs(num.intValue()));
                }
            }
        }
        return map;
    }

    @Transactional
    public void unlockMonth(Integer year, Integer month, Employee currentUser) {
        MonthlyClosing closing = monthlyClosingRepository.findByClosingYearAndClosingMonth(year, month)
                .orElseThrow(() -> new BadRequestException("Kỳ kho tháng " + month + "/" + year + " chưa bị khóa!"));
        monthlyClosingRepository.delete(closing);
        monthlyClosingRepository.flush();
        eventPublisher.publish(
                "MONTH_UNLOCKED",
                "MONTH_LOCK",
                closing.getId(),
                closing.getClosingCode(),
                "OPEN",
                "Kỳ kho tháng " + month + "/" + year + " đã được MỞ KHÓA sổ",
                currentUser
        );
    }
}
