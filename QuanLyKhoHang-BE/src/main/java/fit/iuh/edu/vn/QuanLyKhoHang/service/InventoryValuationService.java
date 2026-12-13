package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.AccountingNxtReportDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.AccountingNxtRowDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthlyClosing;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthlyClosingDetail;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Product;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

/**
 * Tính toán Báo cáo Nhập - Xuất - Tồn kế toán theo phương pháp
 * Bình quân gia quyền cuối kỳ (Weighted Average Cost - WAC).
 */
@Service
@Transactional(readOnly = true)
public class InventoryValuationService {

    public static final String VALUATION_METHOD_CODE = "WEIGHTED_AVERAGE";
    public static final String VALUATION_METHOD_LABEL = "Bình quân gia quyền cuối kỳ";

    private final ProductRepository productRepository;
    private final GoodsReceiptRepository goodsReceiptRepository;
    private final GoodsIssueRepository goodsIssueRepository;
    private final GoodsReceiptDetailRepository goodsReceiptDetailRepository;
    private final GoodsIssueDetailRepository goodsIssueDetailRepository;
    private final MonthlyClosingRepository monthlyClosingRepository;

    public InventoryValuationService(
            ProductRepository productRepository,
            GoodsReceiptRepository goodsReceiptRepository,
            GoodsIssueRepository goodsIssueRepository,
            GoodsReceiptDetailRepository goodsReceiptDetailRepository,
            GoodsIssueDetailRepository goodsIssueDetailRepository,
            MonthlyClosingRepository monthlyClosingRepository) {
        this.productRepository = productRepository;
        this.goodsReceiptRepository = goodsReceiptRepository;
        this.goodsIssueRepository = goodsIssueRepository;
        this.goodsReceiptDetailRepository = goodsReceiptDetailRepository;
        this.goodsIssueDetailRepository = goodsIssueDetailRepository;
        this.monthlyClosingRepository = monthlyClosingRepository;
    }

    public AccountingNxtReportDTO calculateAccountingNxt(int year, int month, boolean useLockedSnapshotIfPresent) {
        if (year < 2000 || year > 2100 || month < 1 || month > 12) {
            throw new BadRequestException("Tháng hoặc năm báo cáo không hợp lệ!");
        }

        YearMonth targetYM = YearMonth.of(year, month);
        LocalDateTime periodStart = targetYM.atDay(1).atStartOfDay();
        LocalDateTime periodEnd = targetYM.plusMonths(1).atDay(1).atStartOfDay();

        int importTicketsCount = (int) goodsReceiptRepository.countByStatusAndDateRange(
                ReceiptStatus.DA_DUYET, periodStart, periodEnd);
        int exportTicketsCount = (int) goodsIssueRepository.countByStatusAndDateRange(
                ReceiptStatus.DA_DUYET, periodStart, periodEnd);

        if (useLockedSnapshotIfPresent) {
            Optional<MonthlyClosing> lockedOpt = monthlyClosingRepository.findByYearAndMonthWithDetails(year, month);
            if (lockedOpt.isPresent()) {
                return mapLockedClosingToReport(lockedOpt.get(), importTicketsCount, exportTicketsCount);
            }
        }

        List<Product> products = productRepository.findAllWithCategory();

        // Tìm kỳ chốt sổ gần nhất TRƯỚC targetYM để làm mốc tồn đầu kỳ chuẩn xác
        Optional<MonthlyClosing> baseClosingOpt = findLatestClosingBefore(targetYM);
        Map<Long, MonthlyClosingDetail> baseDetailMap = new HashMap<>();

        Map<Long, Integer> allReceivedMap = toQuantityMap(
                goodsReceiptDetailRepository.sumApprovedQuantityGroupedByProduct(ReceiptStatus.DA_DUYET));
        Map<Long, Integer> allIssuedMap = toQuantityMap(
                goodsIssueDetailRepository.sumApprovedQuantityGroupedByProduct(ReceiptStatus.DA_DUYET));
        YearMonth earliestActivityYM = resolveEarliestActivityMonth(targetYM);

        YearMonth baseNextYM = targetYM;
        LocalDateTime baseEndDateTime = periodStart;
        if (baseClosingOpt.isPresent()) {
            MonthlyClosing baseMeta = baseClosingOpt.get();
            MonthlyClosing baseClosing = monthlyClosingRepository
                    .findByYearAndMonthWithDetails(baseMeta.getClosingYear(), baseMeta.getClosingMonth())
                    .orElse(baseMeta);
            if (baseClosing.getDetails() != null) {
                for (MonthlyClosingDetail d : baseClosing.getDetails()) {
                    if (d.getProduct() != null && d.getProduct().getId() != null) {
                        baseDetailMap.put(d.getProduct().getId(), d);
                    }
                }
            }
            YearMonth baseYM = YearMonth.of(baseClosing.getClosingYear(), baseClosing.getClosingMonth());
            baseNextYM = baseYM.plusMonths(1);
            baseEndDateTime = baseNextYM.atDay(1).atStartOfDay();
        }

        YearMonth rollStartYM = earliestActivityYM.isBefore(baseNextYM) ? earliestActivityYM : baseNextYM;
        if (rollStartYM.isAfter(targetYM)) {
            rollStartYM = targetYM;
        }

        // Lấy toàn bộ chứng từ đã duyệt từ rollStartYM đến hết hiện tại (hoặc periodEnd) để đối soát tồn kho thực tế
        LocalDateTime rollStart = rollStartYM.atDay(1).atStartOfDay();
        LocalDateTime maxQueryEnd = LocalDateTime.now().plusYears(5);
        if (periodEnd.isAfter(maxQueryEnd)) {
            maxQueryEnd = periodEnd;
        }
        List<Object[]> rawReceipts = goodsReceiptDetailRepository.findApprovedReceiptLinesInDateRange(
                ReceiptStatus.DA_DUYET, rollStart, maxQueryEnd);
        List<Object[]> rawIssues = goodsIssueDetailRepository.findApprovedIssueLinesInDateRange(
                ReceiptStatus.DA_DUYET, rollStart, maxQueryEnd);

        Map<Long, Map<YearMonth, ReceiptAgg>> receiptByProductMonth = groupReceiptLines(rawReceipts);
        Map<Long, Map<YearMonth, Integer>> issueByProductMonth = groupIssueLines(rawIssues);
        Map<Long, Integer> receivedAfterBaseMap = baseClosingOpt.isPresent()
                ? sumReceiptQtyFrom(rawReceipts, baseEndDateTime)
                : Collections.emptyMap();
        Map<Long, Integer> issuedAfterBaseMap = baseClosingOpt.isPresent()
                ? sumIssueQtyFrom(rawIssues, baseEndDateTime)
                : Collections.emptyMap();

        List<AccountingNxtRowDTO> rows = new ArrayList<>(products.size());
        for (Product product : products) {
            Long pid = product.getId();
            MonthlyClosingDetail baseDetail = baseDetailMap.get(pid);
            int currentStock = product.getStock() != null ? product.getStock() : 0;

            boolean canUseBaseSnapshot = false;
            YearMonth productStartYM = earliestActivityYM.isAfter(targetYM) ? targetYM : earliestActivityYM;
            if (baseClosingOpt.isPresent() && baseDetail != null) {
                int expectedQtyAtBaseEnd = Math.max(
                        0,
                        currentStock - receivedAfterBaseMap.getOrDefault(pid, 0) + issuedAfterBaseMap.getOrDefault(pid, 0)
                );
                int snapshotQty = baseDetail.getClosingQuantity() != null ? baseDetail.getClosingQuantity() : 0;
                if (snapshotQty == expectedQtyAtBaseEnd) {
                    canUseBaseSnapshot = true;
                    productStartYM = baseNextYM.isAfter(targetYM) ? targetYM : baseNextYM;
                }
            }

            rows.add(computeProductRow(
                    product,
                    productStartYM,
                    targetYM,
                    canUseBaseSnapshot,
                    baseDetail,
                    allReceivedMap,
                    allIssuedMap,
                    receiptByProductMonth.getOrDefault(pid, Collections.emptyMap()),
                    issueByProductMonth.getOrDefault(pid, Collections.emptyMap())
            ));
        }

        return buildReportDTO(year, month, false, null, null, null,
                importTicketsCount, exportTicketsCount, rows);
    }

    private AccountingNxtRowDTO computeProductRow(
            Product product,
            YearMonth startYM,
            YearMonth targetYM,
            boolean hasBaseClosing,
            MonthlyClosingDetail baseDetail,
            Map<Long, Integer> allReceivedMap,
            Map<Long, Integer> allIssuedMap,
            Map<YearMonth, ReceiptAgg> receiptByMonth,
            Map<YearMonth, Integer> issueByMonth) {

        BigDecimal fallbackUnitPrice = nonNullAmount(product.getUnitPrice());
        int qty;
        BigDecimal value;

        if (hasBaseClosing) {
            if (baseDetail != null) {
                qty = baseDetail.getClosingQuantity() != null ? baseDetail.getClosingQuantity() : 0;
                value = baseDetail.getClosingValue() != null
                        ? baseDetail.getClosingValue()
                        : fallbackUnitPrice.multiply(BigDecimal.valueOf(qty));
            } else {
                qty = 0;
                value = BigDecimal.ZERO;
            }
        } else {
            int currentStock = product.getStock() != null ? product.getStock() : 0;
            int allRec = allReceivedMap.getOrDefault(product.getId(), 0);
            int allIss = allIssuedMap.getOrDefault(product.getId(), 0);
            qty = Math.max(0, currentStock - allRec + allIss);
            value = fallbackUnitPrice.multiply(BigDecimal.valueOf(qty)).setScale(2, RoundingMode.HALF_UP);
        }

        int targetOpeningQty = qty;
        BigDecimal targetOpeningVal = value;
        int targetReceivedQty = 0;
        BigDecimal targetReceivedVal = BigDecimal.ZERO;
        int targetIssuedQty = 0;
        BigDecimal targetIssuedUnitCost = fallbackUnitPrice;
        BigDecimal targetIssuedVal = BigDecimal.ZERO;
        int targetClosingQty = qty;
        BigDecimal targetClosingUnitCost = fallbackUnitPrice;
        BigDecimal targetClosingVal = value;

        YearMonth cursor = startYM;
        while (!cursor.isAfter(targetYM)) {
            int openingQty = qty;
            BigDecimal openingVal = value;

            ReceiptAgg recAgg = receiptByMonth.get(cursor);
            int recQty = recAgg != null ? recAgg.quantity : 0;
            BigDecimal recVal = recAgg != null ? recAgg.totalValue : BigDecimal.ZERO;
            int issQty = issueByMonth.getOrDefault(cursor, 0);

            int availQty = openingQty + recQty;
            BigDecimal availVal = openingVal.add(recVal);

            BigDecimal wacUnitCost = availQty > 0
                    ? availVal.divide(BigDecimal.valueOf(availQty), 2, RoundingMode.HALF_UP)
                    : fallbackUnitPrice;

            BigDecimal issVal;
            int closingQty;
            BigDecimal closingVal;

            if (issQty <= 0) {
                issQty = 0;
                issVal = BigDecimal.ZERO;
                closingQty = availQty;
                closingVal = availVal;
            } else if (issQty >= availQty) {
                // Xuất hết lượng tồn khả dụng: dồn toàn bộ giá trị còn lại vào giá vốn xuất để tồn cuối = 0
                closingQty = 0;
                issVal = availVal;
                closingVal = BigDecimal.ZERO;
            } else {
                closingQty = availQty - issQty;
                issVal = wacUnitCost.multiply(BigDecimal.valueOf(issQty)).setScale(2, RoundingMode.HALF_UP);
                closingVal = availVal.subtract(issVal);
            }

            BigDecimal closingUnitCost = closingQty > 0
                    ? closingVal.divide(BigDecimal.valueOf(closingQty), 2, RoundingMode.HALF_UP)
                    : wacUnitCost;

            if (cursor.equals(targetYM)) {
                targetOpeningQty = openingQty;
                targetOpeningVal = openingVal.setScale(2, RoundingMode.HALF_UP);
                targetReceivedQty = recQty;
                targetReceivedVal = recVal.setScale(2, RoundingMode.HALF_UP);
                targetIssuedQty = issQty;
                targetIssuedUnitCost = wacUnitCost;
                targetIssuedVal = issVal.setScale(2, RoundingMode.HALF_UP);
                targetClosingQty = closingQty;
                targetClosingUnitCost = closingUnitCost;
                targetClosingVal = closingVal.setScale(2, RoundingMode.HALF_UP);
            }

            qty = closingQty;
            value = closingVal;
            cursor = cursor.plusMonths(1);
        }

        return AccountingNxtRowDTO.builder()
                .productId(product.getId())
                .sku(product.getProductCode())
                .name(product.getProductName())
                .categoryName(product.getCategory() != null ? product.getCategory().getCategoryName() : "Khác")
                .openingQuantity(targetOpeningQty)
                .openingValue(targetOpeningVal)
                .receivedQuantity(targetReceivedQty)
                .receivedValue(targetReceivedVal)
                .issuedQuantity(targetIssuedQty)
                .issuedUnitCost(targetIssuedUnitCost)
                .issuedValue(targetIssuedVal)
                .closingQuantity(targetClosingQty)
                .closingUnitCost(targetClosingUnitCost)
                .closingValue(targetClosingVal)
                .frozen(false)
                .build();
    }

    private AccountingNxtReportDTO mapLockedClosingToReport(
            MonthlyClosing closing,
            int importTicketsCount,
            int exportTicketsCount) {

        List<AccountingNxtRowDTO> rows = new ArrayList<>();
        if (closing.getDetails() != null) {
            for (MonthlyClosingDetail d : closing.getDetails()) {
                Product p = d.getProduct();
                BigDecimal fallbackPrice = p != null ? nonNullAmount(p.getUnitPrice()) : BigDecimal.ZERO;

                int openingQty = d.getOpeningQuantity() != null ? d.getOpeningQuantity() : 0;
                int receivedQty = d.getTotalReceived() != null ? d.getTotalReceived() : 0;
                int issuedQty = d.getTotalIssued() != null ? d.getTotalIssued() : 0;
                int closingQty = d.getClosingQuantity() != null ? d.getClosingQuantity() : 0;
                BigDecimal closingVal = nonNullAmount(d.getClosingValue());

                // Tương thích ngược nếu kỳ chốt sổ được tạo trước khi bổ sung cột WAC
                BigDecimal openingVal = d.getOpeningValue() != null
                        ? d.getOpeningValue()
                        : fallbackPrice.multiply(BigDecimal.valueOf(openingQty)).setScale(2, RoundingMode.HALF_UP);
                BigDecimal receivedVal = d.getReceivedValue() != null
                        ? d.getReceivedValue()
                        : fallbackPrice.multiply(BigDecimal.valueOf(receivedQty)).setScale(2, RoundingMode.HALF_UP);
                BigDecimal issuedUnitCost = d.getIssuedUnitCost() != null
                        ? d.getIssuedUnitCost()
                        : fallbackPrice;
                BigDecimal issuedVal = d.getIssuedValue() != null
                        ? d.getIssuedValue()
                        : issuedUnitCost.multiply(BigDecimal.valueOf(issuedQty)).setScale(2, RoundingMode.HALF_UP);

                BigDecimal closingUnitCost = closingQty > 0
                        ? closingVal.divide(BigDecimal.valueOf(closingQty), 2, RoundingMode.HALF_UP)
                        : issuedUnitCost;

                rows.add(AccountingNxtRowDTO.builder()
                        .productId(p != null ? p.getId() : null)
                        .sku(p != null ? p.getProductCode() : "")
                        .name(p != null ? p.getProductName() : "Sản phẩm")
                        .categoryName(p != null && p.getCategory() != null ? p.getCategory().getCategoryName() : "Khác")
                        .openingQuantity(openingQty)
                        .openingValue(openingVal)
                        .receivedQuantity(receivedQty)
                        .receivedValue(receivedVal)
                        .issuedQuantity(issuedQty)
                        .issuedUnitCost(issuedUnitCost)
                        .issuedValue(issuedVal)
                        .closingQuantity(closingQty)
                        .closingUnitCost(closingUnitCost)
                        .closingValue(closingVal)
                        .frozen(true)
                        .build());
            }
        }

        String closedByName = closing.getClosedBy() != null ? closing.getClosedBy().getFullName() : null;
        return buildReportDTO(
                closing.getClosingYear(),
                closing.getClosingMonth(),
                true,
                closing.getClosingCode(),
                closing.getClosedAt(),
                closedByName,
                importTicketsCount,
                exportTicketsCount,
                rows
        );
    }

    private AccountingNxtReportDTO buildReportDTO(
            int year,
            int month,
            boolean periodLocked,
            String closingCode,
            LocalDateTime closedAt,
            String closedByName,
            int importTicketsCount,
            int exportTicketsCount,
            List<AccountingNxtRowDTO> rows) {

        int totalOpeningQty = 0;
        BigDecimal totalOpeningVal = BigDecimal.ZERO;
        int totalReceivedQty = 0;
        BigDecimal totalReceivedVal = BigDecimal.ZERO;
        int totalIssuedQty = 0;
        BigDecimal totalIssuedVal = BigDecimal.ZERO;
        int totalClosingQty = 0;
        BigDecimal totalClosingVal = BigDecimal.ZERO;

        for (AccountingNxtRowDTO r : rows) {
            totalOpeningQty += r.getOpeningQuantity() != null ? r.getOpeningQuantity() : 0;
            totalOpeningVal = totalOpeningVal.add(nonNullAmount(r.getOpeningValue()));
            totalReceivedQty += r.getReceivedQuantity() != null ? r.getReceivedQuantity() : 0;
            totalReceivedVal = totalReceivedVal.add(nonNullAmount(r.getReceivedValue()));
            totalIssuedQty += r.getIssuedQuantity() != null ? r.getIssuedQuantity() : 0;
            totalIssuedVal = totalIssuedVal.add(nonNullAmount(r.getIssuedValue()));
            totalClosingQty += r.getClosingQuantity() != null ? r.getClosingQuantity() : 0;
            totalClosingVal = totalClosingVal.add(nonNullAmount(r.getClosingValue()));
        }

        return AccountingNxtReportDTO.builder()
                .year(year)
                .month(month)
                .periodLocked(periodLocked)
                .closingCode(closingCode)
                .closedAt(closedAt)
                .closedByName(closedByName)
                .valuationMethod(VALUATION_METHOD_CODE)
                .valuationMethodLabel(VALUATION_METHOD_LABEL)
                .importTicketsCount(importTicketsCount)
                .exportTicketsCount(exportTicketsCount)
                .ticketsCount(importTicketsCount + exportTicketsCount)
                .totalOpeningQuantity(totalOpeningQty)
                .totalOpeningValue(totalOpeningVal)
                .totalReceivedQuantity(totalReceivedQty)
                .totalReceivedValue(totalReceivedVal)
                .totalIssuedQuantity(totalIssuedQty)
                .totalIssuedValue(totalIssuedVal)
                .totalClosingQuantity(totalClosingQty)
                .totalClosingValue(totalClosingVal)
                .rows(rows)
                .build();
    }

    private Optional<MonthlyClosing> findLatestClosingBefore(YearMonth targetYM) {
        List<MonthlyClosing> allClosings = monthlyClosingRepository.findAllWithClosedBy();
        if (allClosings == null || allClosings.isEmpty()) {
            return Optional.empty();
        }
        return allClosings.stream()
                .filter(c -> c.getClosingYear() != null && c.getClosingMonth() != null)
                .filter(c -> YearMonth.of(c.getClosingYear(), c.getClosingMonth()).isBefore(targetYM))
                .max(Comparator.comparing(c -> YearMonth.of(c.getClosingYear(), c.getClosingMonth())));
    }

    private YearMonth resolveEarliestActivityMonth(YearMonth targetYM) {
        LocalDateTime earliestReceipt = goodsReceiptDetailRepository.findEarliestApprovedReceiptDate(ReceiptStatus.DA_DUYET);
        LocalDateTime earliestIssue = goodsIssueDetailRepository.findEarliestApprovedIssueDate(ReceiptStatus.DA_DUYET);

        YearMonth earliest = targetYM;
        if (earliestReceipt != null) {
            YearMonth ym = YearMonth.from(earliestReceipt);
            if (ym.isBefore(earliest)) earliest = ym;
        }
        if (earliestIssue != null) {
            YearMonth ym = YearMonth.from(earliestIssue);
            if (ym.isBefore(earliest)) earliest = ym;
        }
        return earliest;
    }

    private Map<Long, Map<YearMonth, ReceiptAgg>> groupReceiptLines(List<Object[]> rows) {
        Map<Long, Map<YearMonth, ReceiptAgg>> result = new HashMap<>();
        if (rows == null) return result;
        for (Object[] row : rows) {
            if (row == null || row.length < 4 || !(row[0] instanceof Long productId)) continue;
            if (!(row[1] instanceof LocalDateTime txDate)) continue;
            int qty = row[2] instanceof Number n ? n.intValue() : 0;
            BigDecimal val = row[3] instanceof BigDecimal bd ? bd
                    : (row[3] instanceof Number n ? BigDecimal.valueOf(n.doubleValue()) : BigDecimal.ZERO);

            YearMonth ym = YearMonth.from(txDate);
            ReceiptAgg agg = result
                    .computeIfAbsent(productId, k -> new HashMap<>())
                    .computeIfAbsent(ym, k -> new ReceiptAgg());
            agg.quantity += qty;
            agg.totalValue = agg.totalValue.add(val);
        }
        return result;
    }

    private Map<Long, Map<YearMonth, Integer>> groupIssueLines(List<Object[]> rows) {
        Map<Long, Map<YearMonth, Integer>> result = new HashMap<>();
        if (rows == null) return result;
        for (Object[] row : rows) {
            if (row == null || row.length < 3 || !(row[0] instanceof Long productId)) continue;
            if (!(row[1] instanceof LocalDateTime txDate)) continue;
            int qty = row[2] instanceof Number n ? n.intValue() : 0;

            YearMonth ym = YearMonth.from(txDate);
            result.computeIfAbsent(productId, k -> new HashMap<>())
                    .merge(ym, qty, Integer::sum);
        }
        return result;
    }

    private Map<Long, Integer> sumReceiptQtyFrom(List<Object[]> rows, LocalDateTime fromDate) {
        Map<Long, Integer> map = new HashMap<>();
        if (rows == null) return map;
        for (Object[] row : rows) {
            if (row == null || row.length < 4 || !(row[0] instanceof Long productId)) continue;
            if (!(row[1] instanceof LocalDateTime txDate) || txDate.isBefore(fromDate)) continue;
            int qty = row[2] instanceof Number n ? n.intValue() : 0;
            map.merge(productId, qty, Integer::sum);
        }
        return map;
    }

    private Map<Long, Integer> sumIssueQtyFrom(List<Object[]> rows, LocalDateTime fromDate) {
        Map<Long, Integer> map = new HashMap<>();
        if (rows == null) return map;
        for (Object[] row : rows) {
            if (row == null || row.length < 3 || !(row[0] instanceof Long productId)) continue;
            if (!(row[1] instanceof LocalDateTime txDate) || txDate.isBefore(fromDate)) continue;
            int qty = row[2] instanceof Number n ? n.intValue() : 0;
            map.merge(productId, qty, Integer::sum);
        }
        return map;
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

    private BigDecimal nonNullAmount(BigDecimal value) {
        return value != null ? value : BigDecimal.ZERO;
    }

    private static final class ReceiptAgg {
        int quantity = 0;
        BigDecimal totalValue = BigDecimal.ZERO;
    }
}
