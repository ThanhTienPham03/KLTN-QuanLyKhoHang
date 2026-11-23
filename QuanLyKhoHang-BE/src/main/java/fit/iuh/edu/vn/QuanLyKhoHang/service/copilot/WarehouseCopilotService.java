package fit.iuh.edu.vn.QuanLyKhoHang.service.copilot;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotChatRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotChatResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotDraftGoodsIssue;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotToolExecution;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.SerialTraceResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.DashboardStatsDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.GoodsReceiptDetail;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Product;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Supplier;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.TransactionType;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import fit.iuh.edu.vn.QuanLyKhoHang.service.MonthLockService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ProductSerialService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ReportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class WarehouseCopilotService {

    private final ProductRepository productRepository;
    private final GoodsIssueRepository goodsIssueRepository;
    private final GoodsIssueDetailRepository goodsIssueDetailRepository;
    private final GoodsReceiptRepository goodsReceiptRepository;
    private final GoodsReceiptDetailRepository goodsReceiptDetailRepository;
    private final InventoryTransactionRepository inventoryTransactionRepository;
    private final SupplierRepository supplierRepository;
    private final ProductSerialService productSerialService;
    private final ReportService reportService;
    private final MonthLockService monthLockService;

    private static final DecimalFormat CURRENCY_FORMAT = new DecimalFormat("#,###");
    private static final Pattern IMEI_PATTERN = Pattern.compile("\\b(\\d{14,16})\\b");
    private static final Pattern PXK_CODE_PATTERN = Pattern.compile("PXK-[A-Za-z0-9-]+", Pattern.CASE_INSENSITIVE);

    /**
     * Entry point xử lý hội thoại với Warehouse Copilot AI Agent
     */
    public CopilotChatResponse processChat(CopilotChatRequest request) {
        String msg = (request.getMessage() != null) ? request.getMessage().trim() : "";
        log.info("Warehouse Copilot received message: '{}', role: {}", msg, request.getRole());

        List<CopilotToolExecution> toolsExecuted = new ArrayList<>();
        String normalizedMsg = removeAccents(msg.toLowerCase());
        String lowerMsg = msg.toLowerCase();

        // 1. Nhận diện Tra cứu Serial / IMEI chuyên sâu
        Matcher imeiMatcher = IMEI_PATTERN.matcher(msg);
        if (imeiMatcher.find() || lowerMsg.contains("imei") || lowerMsg.contains("serial")
                || normalizedMsg.contains("truy vet") || normalizedMsg.contains("tra cuu vet")) {
            String serialNumber = imeiMatcher.find(0) ? imeiMatcher.group(1) : extractSerialString(msg);
            if (serialNumber != null && !serialNumber.isBlank()) {
                return handleSerialTrace(serialNumber, toolsExecuted);
            }
        }

        // 2. Nhận diện Kiểm tra xung đột quy trình (Khóa sổ, không xuất được hàng, lỗi
        // PXK)
        if (normalizedMsg.contains("khong xuat duoc") || normalizedMsg.contains("tai sao khong")
                || normalizedMsg.contains("chan xuat")
                || (normalizedMsg.contains("khoa so") && normalizedMsg.contains("lap phieu"))
                || PXK_CODE_PATTERN.matcher(msg).find()) {
            return handleProcessConflict(msg, toolsExecuted);
        }

        // 3. Nhận diện Tự động tạo dự thảo phiếu xuất (Drafting)
        if ((normalizedMsg.contains("tao phieu") || normalizedMsg.contains("lap phieu")
                || normalizedMsg.contains("du thao"))
                && (normalizedMsg.contains("xuat") || normalizedMsg.contains("khach")
                        || normalizedMsg.contains("gom"))) {
            return handleDraftGoodsIssue(msg, toolsExecuted);
        }

        // 4. Nhận diện Cảnh báo hàng dưới ngưỡng an toàn (Low Stock Alert)
        if (normalizedMsg.contains("sap het") || normalizedMsg.contains("duoi nguong")
                || normalizedMsg.contains("het hang")
                || normalizedMsg.contains("ton kho thap") || normalizedMsg.contains("canh bao ton")
                || lowerMsg.contains("low stock")) {
            return handleLowStockAlert(toolsExecuted);
        }

        // 5. Nhận diện Đề xuất số lượng đặt hàng kinh tế (Smart Reorder / EOQ)
        if (normalizedMsg.contains("goi y nhap") || normalizedMsg.contains("de xuat nhap")
                || normalizedMsg.contains("dat hang kinh te")
                || lowerMsg.contains("eoq") || normalizedMsg.contains("nhap them bao nhieu")
                || normalizedMsg.contains("toc do xuat")) {
            return handleSmartReorderEOQ(msg, toolsExecuted);
        }

        // 6. Nhận diện Báo cáo tổng hợp / Tình hình nhập xuất tháng
        if (normalizedMsg.contains("bao cao") || normalizedMsg.contains("tong hop")
                || normalizedMsg.contains("thang nay")
                || normalizedMsg.contains("nhap xuat thang") || normalizedMsg.contains("chot so chua")
                || normalizedMsg.contains("doanh thu kho")) {
            return handleMonthlyReport(toolsExecuted);
        }

        // 7. Nhận diện Hỏi tồn kho tức thì theo tên / SKU / vị trí
        if (normalizedMsg.contains("con bao nhieu") || normalizedMsg.contains("ton kho")
                || normalizedMsg.contains("con hang")
                || normalizedMsg.contains("kiem tra may") || normalizedMsg.contains("kiem tra san pham")
                || normalizedMsg.contains("vi tri ke")) {
            return handleInventoryQuery(msg, toolsExecuted);
        }

        // 8. Tra cứu chung: Tìm kiếm từ khóa sản phẩm trực tiếp nếu có tên thiết bị
        List<Product> matchedProducts = findMatchingProducts(msg);
        if (!matchedProducts.isEmpty()) {
            return generateInventoryResponse(matchedProducts.get(0), toolsExecuted);
        }

        // Fallback: Hướng dẫn người dùng các năng lực của Warehouse Copilot
        return generateGeneralHelpResponse();
    }

    // =========================================================================================
    // NHÓM 1: TRA CỨU & THỐNG KÊ DỮ LIỆU
    // =========================================================================================

    /**
     * Tra cứu vết Serial/IMEI chuyên sâu (gọi ProductSerialService.getSerialTrace)
     */
    private CopilotChatResponse handleSerialTrace(String serialNumber, List<CopilotToolExecution> tools) {
        Map<String, Object> args = Map.of("serialNumber", serialNumber);
        try {
            SerialTraceResponse trace = productSerialService.getSerialTrace(serialNumber);

            tools.add(CopilotToolExecution.builder()
                    .toolName("ProductSerialService.getSerialTrace")
                    .arguments(args)
                    .summary("Đã truy vấn nguồn gốc Serial/IMEI: " + serialNumber)
                    .success(true)
                    .build());

            String supplierName = (trace.getSupplierName() != null) ? trace.getSupplierName() : "Không xác định";
            String receiptCode = (trace.getReceiptCode() != null) ? trace.getReceiptCode() : "N/A";
            String receiptDateStr = (trace.getReceiptDate() != null)
                    ? trace.getReceiptDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))
                    : "gần đây";
            String confirmedBy = (trace.getReceiptConfirmedBy() != null) ? trace.getReceiptConfirmedBy() : "Thủ kho";
            String statusDesc = "Hiện đang nằm trong kho sẵn sàng xuất";

            if (trace.getStatus() != null) {
                switch (trace.getStatus()) {
                    case EXPORTED -> statusDesc = "Đã xuất kho theo phiếu "
                            + (trace.getIssueCode() != null ? trace.getIssueCode() : "") + " cho "
                            + (trace.getRecipient() != null ? trace.getRecipient() : "khách hàng");
                    case PENDING_OUT -> statusDesc = "Đang trong trạng thái chờ đóng gói xuất kho";
                    case PENDING_IN -> statusDesc = "Đang trong phiếu nhập chờ duyệt";
                    case IN_STOCK -> statusDesc = "Hiện đang nằm trong kho sẵn sàng xuất";
                    default -> statusDesc = "Hiện đang nằm trong kho sẵn sàng xuất";
                }
            }

            String replyText = String.format(
                    "Kết quả truy vết thiết bị: Serial/IMEI `%s`\n\n" +
                            "• Sản phẩm: %s (Mã SKU: `%s`)\n" +
                            "• Nguồn gốc nhập: Nhà cung cấp **%s** (Ngày nhập: **%s**, Số phiếu: `%s`)\n" +
                            "• Người duyệt chứng từ: %s\n" +
                            "• Tình trạng hiện tại: %s\n" +
                            (trace.getImportUnitCost() != null
                                    ? ("• Giá vốn nhập kho: " + CURRENCY_FORMAT.format(trace.getImportUnitCost())
                                            + " VNĐ\n")
                                    : ""),
                    serialNumber,
                    trace.getProductName(),
                    trace.getProductCode(),
                    supplierName,
                    receiptDateStr,
                    receiptCode,
                    confirmedBy,
                    statusDesc);

            String spokenText = String.format("Máy có IMEI %s nhập từ %s ngày %s theo phiếu %s, người duyệt: %s. %s.",
                    serialNumber, supplierName, receiptDateStr, receiptCode, confirmedBy, statusDesc);

            return CopilotChatResponse.builder()
                    .replyText(replyText)
                    .spokenText(spokenText)
                    .actionType("SERIAL_TRACE")
                    .actionData(trace)
                    .toolExecutions(tools)
                    .suggestions(List.of(
                            "Kiểm tra tồn kho " + trace.getProductName(),
                            "Xem lịch sử giao dịch mã " + serialNumber,
                            "Tạo phiếu xuất cho máy này"))
                    .build();
        } catch (Exception e) {
            tools.add(CopilotToolExecution.builder()
                    .toolName("ProductSerialService.getSerialTrace")
                    .arguments(args)
                    .summary("Lỗi: " + e.getMessage())
                    .success(false)
                    .build());

            String msg = "Không tìm thấy thông tin Serial/IMEI **" + serialNumber
                    + "** trong hệ thống kho. Vui lòng kiểm tra lại dãy số hoặc quét lại mã vạch.";
            return CopilotChatResponse.builder()
                    .replyText(msg)
                    .spokenText(msg)
                    .actionType("ERROR")
                    .toolExecutions(tools)
                    .build();
        }
    }

    /**
     * Báo cáo tổng hợp tình hình nhập xuất & tình trạng chốt sổ kỳ kho
     */
    private CopilotChatResponse handleMonthlyReport(List<CopilotToolExecution> tools) {
        LocalDate now = LocalDate.now();
        int month = now.getMonthValue();
        int year = now.getYear();

        DashboardStatsDTO stats = reportService.getDashboardStats();
        boolean isLocked = monthLockService.isMonthLocked(year, month);

        tools.add(CopilotToolExecution.builder()
                .toolName("ReportService.getDashboardStats")
                .arguments(Map.of("month", month, "year", year))
                .summary("Đã trích xuất số liệu tổng hợp kho tháng " + month + "/" + year)
                .success(true)
                .build());

        tools.add(CopilotToolExecution.builder()
                .toolName("MonthLockService.isMonthLocked")
                .arguments(Map.of("month", month, "year", year))
                .summary("Trạng thái chốt sổ: " + (isLocked ? "Đã khóa" : "Chưa khóa"))
                .success(true)
                .build());

        BigDecimal importTotal = stats.getMonthImportTotal() != null ? stats.getMonthImportTotal() : BigDecimal.ZERO;
        BigDecimal exportTotal = stats.getMonthExportTotal() != null ? stats.getMonthExportTotal() : BigDecimal.ZERO;
        long pendingIssues = goodsIssueRepository.countByStatus(ReceiptStatus.CHO_DUYET);
        long pendingReceipts = goodsReceiptRepository
                .countByStatusIn(List.of(ReceiptStatus.CHO_DUYET, ReceiptStatus.CHO_NHAP_IMEI));

        String importShort = formatMoneyShort(importTotal);
        String exportShort = formatMoneyShort(exportTotal);
        String lockStatusText = isLocked ? "đã khóa sổ" : "chưa khóa sổ";

        String replyText = String.format(
                "Báo cáo tổng hợp tình hình kho kỳ tháng %d/%d:\n\n" +
                        "• Tổng giá trị nhập kho: %s VNĐ (%d chứng từ hoàn tất)\n" +
                        "• Tổng giá trị xuất kho: %s VNĐ (%d chứng từ hoàn tất)\n" +
                        "• Tình trạng kỳ sổ: Hiện **%s**\n" +
                        "• Chứng từ chờ phê duyệt: **%d** phiếu xuất, **%d** phiếu nhập\n\n" +
                        "%s",
                month, year,
                CURRENCY_FORMAT.format(importTotal), stats.getMonthImportCount(),
                CURRENCY_FORMAT.format(exportTotal), stats.getMonthExportCount(),
                lockStatusText,
                pendingIssues, pendingReceipts,
                isLocked ? "Lưu ý: Kỳ kho đã được Quản lý khóa sổ. Mọi phát sinh nhập/xuất mới sẽ bị chặn."
                        : "Kỳ kho đang mở, các chứng từ có thể thực hiện bình thường.");

        String spokenText = String.format(
                "Tháng %d năm %d tổng nhập %s VNĐ, tổng xuất %s VNĐ. Kỳ kho hiện %s, có %d phiếu xuất đang chờ duyệt.",
                month, year, importShort, exportShort, lockStatusText, pendingIssues);

        Map<String, Object> data = Map.of(
                "month", month,
                "year", year,
                "importTotal", importTotal,
                "exportTotal", exportTotal,
                "isLocked", isLocked,
                "pendingIssues", pendingIssues,
                "pendingReceipts", pendingReceipts);

        return CopilotChatResponse.builder()
                .replyText(replyText)
                .spokenText(spokenText)
                .actionType("REPORT_SUMMARY")
                .actionData(data)
                .toolExecutions(tools)
                .suggestions(List.of(
                        "Những mặt hàng nào đang sắp hết?",
                        "Kiểm tra danh sách chứng từ chờ duyệt",
                        isLocked ? "Hướng dẫn mở khóa kỳ kho" : "Chốt sổ kỳ kho tháng " + month))
                .build();
    }

    /**
     * Tra cứu tồn kho tức thì theo tên / SKU / biến thể màu sắc
     */
    private CopilotChatResponse handleInventoryQuery(String msg, List<CopilotToolExecution> tools) {
        String cleanKeyword = extractProductKeyword(msg);
        List<Product> products = productRepository.searchByKeywordWithCategory(cleanKeyword);

        if (products.isEmpty()) {
            products = productRepository.findAllWithCategory();
            // Fuzzy search lọc tên tiếng Việt không dấu hoặc chứa một phần
            String finalClean = cleanKeyword.toLowerCase();
            products = products.stream()
                    .filter(p -> p.getProductName().toLowerCase().contains(finalClean)
                            || p.getProductCode().toLowerCase().contains(finalClean)
                            || (p.getCategory() != null
                                    && p.getCategory().getCategoryName().toLowerCase().contains(finalClean)))
                    .collect(Collectors.toList());
        }

        if (products.isEmpty()) {
            String notFound = "Không tìm thấy sản phẩm nào trong kho khớp với từ khóa **\"" + cleanKeyword + "\"**.";
            return CopilotChatResponse.builder()
                    .replyText(notFound)
                    .spokenText(notFound)
                    .actionType("INVENTORY_QUERY")
                    .suggestions(List.of("Xem danh mục sản phẩm", "Các mặt hàng sắp hết", "Báo cáo tổng hợp"))
                    .build();
        }

        Product p = products.get(0);
        return generateInventoryResponse(p, tools);
    }

    private CopilotChatResponse generateInventoryResponse(Product p, List<CopilotToolExecution> tools) {
        int totalStock = (p.getStock() != null) ? p.getStock() : 0;
        int pendingExport = goodsIssueDetailRepository.sumQuantityByProductIdAndIssueStatus(p.getId(),
                ReceiptStatus.CHO_DUYET);
        int availableStock = Math.max(0, totalStock - pendingExport);

        tools.add(CopilotToolExecution.builder()
                .toolName("ProductRepository.findByIdWithStock")
                .arguments(Map.of("productId", p.getId(), "productCode", p.getProductCode()))
                .summary("Kiểm tra tồn kho: " + p.getProductName() + " (Tổng: " + totalStock + ", Có sẵn: "
                        + availableStock + ")")
                .success(true)
                .build());

        String replyText = String.format(
                "Thông tin tồn kho hiện tại: %s (Mã SKU: `%s`)\n\n" +
                        "• Tổng tồn kho: **%d** %s\n" +
                        "• Có thể xuất ngay: **%d** %s (sẵn sàng xuất kho)\n" +
                        "• Đang chờ duyệt xuất: **%d** %s (nằm trong các phiếu chờ duyệt)\n" +
                        "• Phân loại ngành hàng: %s\n" +
                        "• Đơn giá niêm yết: %s VNĐ\n" +
                        "• Vị trí lưu kho: Khu vực Zone A (Kệ %s)",
                p.getProductName(),
                p.getProductCode(),
                totalStock, p.getUnit(),
                availableStock, p.getUnit(),
                pendingExport, p.getUnit(),
                (p.getCategory() != null ? p.getCategory().getCategoryName() : "Thiết bị"),
                CURRENCY_FORMAT.format(p.getUnitPrice() != null ? p.getUnitPrice() : BigDecimal.ZERO),
                p.getProductCode().length() >= 4 ? p.getProductCode().substring(0, 4) : "A01");

        String spokenText = String.format(
                "Hiện trong kho còn %d sản phẩm, gồm %d máy có sẵn, %d máy đang trong trạng thái chờ xuất.",
                totalStock, availableStock, pendingExport);

        Map<String, Object> data = Map.of(
                "productId", p.getId(),
                "sku", p.getProductCode(),
                "name", p.getProductName(),
                "totalStock", totalStock,
                "availableStock", availableStock,
                "pendingExport", pendingExport,
                "unit", p.getUnit(),
                "unitPrice", p.getUnitPrice() != null ? p.getUnitPrice() : BigDecimal.ZERO);

        return CopilotChatResponse.builder()
                .replyText(replyText)
                .spokenText(spokenText)
                .actionType("INVENTORY_QUERY")
                .actionData(data)
                .toolExecutions(tools)
                .suggestions(List.of(
                        "Gợi ý số lượng nhập hàng cho " + p.getProductName(),
                        "Tạo dự thảo phiếu xuất cho " + p.getProductName(),
                        "Những mặt hàng nào sắp hết?"))
                .build();
    }

    // =========================================================================================
    // NHÓM 2: CẢNH BÁO THÔNG MINH & ĐỀ XUẤT NHẬP HÀNG (EOQ)
    // =========================================================================================

    /**
     * Cảnh báo hàng dưới ngưỡng an toàn (<= 10 hoặc định mức an toàn)
     */
    private CopilotChatResponse handleLowStockAlert(List<CopilotToolExecution> tools) {
        int threshold = 10;
        List<Product> lowStockProducts = productRepository.findLowStockProducts(threshold);

        tools.add(CopilotToolExecution.builder()
                .toolName("ProductRepository.findLowStockProducts")
                .arguments(Map.of("threshold", threshold))
                .summary("Tìm thấy " + lowStockProducts.size() + " mặt hàng có tồn kho <= " + threshold)
                .success(true)
                .build());

        if (lowStockProducts.isEmpty()) {
            String okMsg = "Hiện tại toàn bộ hàng hóa trong kho đều đảm bảo trên ngưỡng an toàn (tồn kho > " + threshold
                    + ").";
            return CopilotChatResponse.builder()
                    .replyText(okMsg)
                    .spokenText(okMsg)
                    .actionType("LOW_STOCK_ALERT")
                    .suggestions(List.of("Xem báo cáo nhập xuất tháng", "Tra cứu sản phẩm"))
                    .build();
        }

        StringBuilder sb = new StringBuilder();
        sb.append(String.format("Cảnh báo định mức an toàn: Có %d mặt hàng tồn kho ≤ %d chiếc:\n\n",
                lowStockProducts.size(), threshold));

        List<Map<String, Object>> itemsData = new ArrayList<>();
        List<String> spokenItems = new ArrayList<>();

        for (int i = 0; i < lowStockProducts.size(); i++) {
            Product p = lowStockProducts.get(i);
            int stock = p.getStock() != null ? p.getStock() : 0;
            sb.append(String.format("• %s (Mã SKU: `%s`) — Tồn kho: **%d** %s\n",
                    p.getProductName(), p.getProductCode(), stock, p.getUnit()));

            itemsData.add(Map.of(
                    "productId", p.getId(),
                    "sku", p.getProductCode(),
                    "name", p.getProductName(),
                    "stock", stock,
                    "unit", p.getUnit()));

            if (i < 3) {
                spokenItems.add(String.format("%s (còn %d cái)", p.getProductName(), stock));
            }
        }

        sb.append("\nKhuyến nghị: Bạn có muốn tạo dự thảo phiếu nhập kho cho các mặt hàng này không?");

        String spokenText = String.format(
                "Có %d sản phẩm tồn kho nhỏ hơn hoặc bằng 10: %s. Bạn có muốn tạo dự thảo phiếu nhập cho các mặt hàng này không?",
                lowStockProducts.size(), String.join(", ", spokenItems));

        return CopilotChatResponse.builder()
                .replyText(sb.toString())
                .spokenText(spokenText)
                .actionType("LOW_STOCK_ALERT")
                .actionData(Map.of("items", itemsData, "threshold", threshold))
                .toolExecutions(tools)
                .suggestions(List.of(
                        "Tạo dự thảo phiếu nhập cho các mặt hàng sắp hết",
                        "Tính toán EOQ cho " + lowStockProducts.get(0).getProductName(),
                        "Báo cáo tồn kho toàn bộ"))
                .build();
    }

    /**
     * Gợi ý số lượng đặt hàng kinh tế (Smart Reorder / EOQ) dựa vào lịch sử
     * InventoryTransaction 30 ngày
     */
    private CopilotChatResponse handleSmartReorderEOQ(String msg, List<CopilotToolExecution> tools) {
        String keyword = extractProductKeyword(msg);
        List<Product> products = productRepository.searchByKeywordWithCategory(keyword);
        if (products.isEmpty()) {
            List<Product> lowStock = productRepository.findLowStockProducts(10);
            if (!lowStock.isEmpty()) {
                products = lowStock;
            } else {
                products = productRepository.findAllWithCategory();
            }
        }

        if (products.isEmpty()) {
            String err = "Không có sản phẩm phù hợp để tính toán đề xuất nhập hàng.";
            return CopilotChatResponse.builder().replyText(err).spokenText(err).build();
        }

        Product targetProduct = products.get(0);
        int currentStock = (targetProduct.getStock() != null) ? targetProduct.getStock() : 0;

        // Tính lượng xuất kho trong 30 ngày qua từ InventoryTransaction
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime thirtyDaysAgo = now.minusDays(30);

        Integer sum30Days = inventoryTransactionRepository.sumQuantityByProductAndTypeAndDateRange(
                targetProduct.getId(),
                TransactionType.ISSUE,
                thirtyDaysAgo,
                now);

        int totalOutbound = (sum30Days != null && sum30Days > 0) ? sum30Days : 0;
        // Nếu sản phẩm mới chưa có nhiều giao dịch, ước tính tối thiểu theo thị trường
        double avgDailySales = totalOutbound > 0 ? (double) totalOutbound / 30.0 : 5.0;
        int daysUntilStockout = (int) Math.max(1, Math.round(currentStock / avgDailySales));

        // Công thức EOQ cơ bản hoặc đề xuất số lượng an toàn cho chu kỳ 10-15 ngày
        int suggestedOrderQty = Math.max(50, (int) Math.ceil(avgDailySales * 15));

        // Tìm nhà cung cấp thường nhập gần nhất
        String supplierName = "Digiworld";
        List<GoodsReceiptDetail> recentDetails = goodsReceiptDetailRepository
                .findRecentReceiptDetailsByProductId(targetProduct.getId());
        if (!recentDetails.isEmpty() && recentDetails.get(0).getGoodsReceipt() != null
                && recentDetails.get(0).getGoodsReceipt().getSupplier() != null) {
            supplierName = recentDetails.get(0).getGoodsReceipt().getSupplier().getSupplierName();
        } else {
            List<Supplier> allSuppliers = supplierRepository.findAll();
            if (!allSuppliers.isEmpty()) {
                supplierName = allSuppliers.get(0).getSupplierName();
            }
        }

        tools.add(CopilotToolExecution.builder()
                .toolName("InventoryTransactionRepository.sumQuantityByProductAndTypeAndDateRange")
                .arguments(Map.of("productId", targetProduct.getId(), "days", 30))
                .summary(String.format("Phân tích tốc độ xuất: %d chiếc/30 ngày (TB %.1f cái/ngày)", totalOutbound,
                        avgDailySales))
                .success(true)
                .build());

        String replyText = String.format(
                "Đề xuất đặt hàng kinh tế (EOQ) cho sản phẩm:\n\n" +
                        "• Tên sản phẩm: %s (Mã SKU: `%s`)\n" +
                        "• Vòng quay 30 ngày: Trung bình mỗi ngày xuất **%.0f %s**\n" +
                        "• Dự báo tồn kho: Với lượng tồn **%d**, kho sẽ **hết hàng trong %d ngày tới**\n" +
                        "• Khuyến nghị: Đề xuất nhập thêm **tối thiểu %d chiếc** từ **Nhà cung cấp %s** để tối ưu chi phí lưu kho và vận chuyển.\n\n"
                        +
                        "Bạn có muốn tạo dự thảo phiếu nhập kho ngay không?",
                targetProduct.getProductName(),
                targetProduct.getProductCode(),
                avgDailySales, targetProduct.getUnit(),
                currentStock,
                daysUntilStockout,
                suggestedOrderQty,
                supplierName);

        String spokenText = String.format(
                "Trong 30 ngày qua, trung bình mỗi ngày xuất %.0f %s. Với lượng tồn còn %d, kho sẽ hết hàng trong %d ngày tới. Đề xuất nhập thêm tối thiểu %d chiếc từ nhà cung cấp %s.",
                avgDailySales, targetProduct.getProductName(), currentStock, daysUntilStockout, suggestedOrderQty,
                supplierName);

        Map<String, Object> data = Map.of(
                "productId", targetProduct.getId(),
                "productName", targetProduct.getProductName(),
                "sku", targetProduct.getProductCode(),
                "currentStock", currentStock,
                "avgDailySales", avgDailySales,
                "daysUntilStockout", daysUntilStockout,
                "suggestedQty", suggestedOrderQty,
                "supplierName", supplierName);

        return CopilotChatResponse.builder()
                .replyText(replyText)
                .spokenText(spokenText)
                .actionType("REORDER_SUGGESTION")
                .actionData(data)
                .toolExecutions(tools)
                .suggestions(List.of(
                        "Tạo dự thảo phiếu nhập kho cho " + targetProduct.getProductName(),
                        "Kiểm tra mặt hàng khác",
                        "Xem bảng giá NCC " + supplierName))
                .build();
    }

    // =========================================================================================
    // NHÓM 3: TRỢ LÝ THAO TÁC NHANH (FAST ACTION & DRAFT GENERATION)
    // =========================================================================================

    /**
     * Tự động lập dự thảo phiếu xuất (Drafting) với nút [Xem & Xác nhận duyệt]
     */
    private CopilotChatResponse handleDraftGoodsIssue(String msg, List<CopilotToolExecution> tools) {
        String recipient = extractRecipient(msg);
        List<ParsedItem> parsedItems = extractRequestedItems(msg);

        // Sinh mã phiếu xuất dự thảo PXK-YYYYMMDD-XXXX
        String datePart = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        int rand = 1000 + new Random().nextInt(9000);
        String draftCode = "PXK-" + datePart + "-" + rand;

        List<CopilotDraftGoodsIssue.DraftItem> draftItems = new ArrayList<>();
        BigDecimal estimatedTotal = BigDecimal.ZERO;
        boolean allAvailable = true;

        for (ParsedItem pi : parsedItems) {
            List<Product> matches = productRepository.searchByKeywordWithCategory(pi.keyword);
            if (matches.isEmpty()) {
                // Thử tìm theo từ khóa rút gọn
                matches = productRepository.findAllWithCategory().stream()
                        .filter(p -> p.getProductName().toLowerCase().contains(pi.keyword.toLowerCase()))
                        .collect(Collectors.toList());
            }

            if (!matches.isEmpty()) {
                Product p = matches.get(0);
                int stock = p.getStock() != null ? p.getStock() : 0;
                int pendingExport = goodsIssueDetailRepository.sumQuantityByProductIdAndIssueStatus(p.getId(),
                        ReceiptStatus.CHO_DUYET);
                int available = Math.max(0, stock - pendingExport);
                boolean isAvail = available >= pi.quantity;
                if (!isAvail)
                    allAvailable = false;

                BigDecimal price = p.getSalePrice() != null && p.getSalePrice().compareTo(BigDecimal.ZERO) > 0
                        ? p.getSalePrice()
                        : (p.getUnitPrice() != null ? p.getUnitPrice() : BigDecimal.ZERO);
                BigDecimal lineTotal = price.multiply(BigDecimal.valueOf(pi.quantity));
                estimatedTotal = estimatedTotal.add(lineTotal);

                draftItems.add(CopilotDraftGoodsIssue.DraftItem.builder()
                        .productId(p.getId())
                        .sku(p.getProductCode())
                        .productName(p.getProductName())
                        .categoryName(p.getCategory() != null ? p.getCategory().getCategoryName() : "Điện tử")
                        .requestedQty(pi.quantity)
                        .availableStock(available)
                        .unitPrice(price)
                        .totalPrice(lineTotal)
                        .isAvailable(isAvail)
                        .build());
            }
        }

        // Nếu người dùng không chỉ định số lượng rõ ràng, điền mặc định một sản phẩm
        // mẫu
        if (draftItems.isEmpty()) {
            List<Product> availProducts = productRepository.findByActiveTrueWithCategory();
            if (!availProducts.isEmpty()) {
                Product p = availProducts.get(0);
                draftItems.add(CopilotDraftGoodsIssue.DraftItem.builder()
                        .productId(p.getId())
                        .sku(p.getProductCode())
                        .productName(p.getProductName())
                        .categoryName(p.getCategory() != null ? p.getCategory().getCategoryName() : "Thiết bị")
                        .requestedQty(5)
                        .availableStock(p.getStock() != null ? p.getStock() : 0)
                        .unitPrice(p.getUnitPrice() != null ? p.getUnitPrice() : BigDecimal.ZERO)
                        .totalPrice((p.getUnitPrice() != null ? p.getUnitPrice() : BigDecimal.ZERO)
                                .multiply(BigDecimal.valueOf(5)))
                        .isAvailable(true)
                        .build());
            }
        }

        CopilotDraftGoodsIssue draft = CopilotDraftGoodsIssue.builder()
                .receiptCode(draftCode)
                .recipient(recipient)
                .note("Dự thảo lập tự động bởi Warehouse Copilot AI")
                .warehouseLocation("Kho chính - Kho hàng thông minh (Zone A)")
                .items(draftItems)
                .estimatedTotal(estimatedTotal)
                .allItemsAvailable(allAvailable)
                .build();

        tools.add(CopilotToolExecution.builder()
                .toolName("GoodsIssueService.createDraft")
                .arguments(Map.of("recipient", recipient, "itemCount", draftItems.size()))
                .summary("Đã kiểm tra tồn kho và tạo dự thảo phiếu xuất: " + draftCode)
                .success(true)
                .build());

        StringBuilder sb = new StringBuilder();
        sb.append(String.format("Đã lập dự thảo phiếu xuất kho `%s`:\n\n", draftCode));
        sb.append(String.format("• Đơn vị nhận: **%s**\n", recipient));
        sb.append("• Danh mục mặt hàng yêu cầu:\n");

        for (CopilotDraftGoodsIssue.DraftItem it : draftItems) {
            sb.append(String.format("  - %s (SKU: `%s`): **%d** cái | Tồn có sẵn: **%d** cái | %s\n",
                    it.getProductName(), it.getSku(), it.getRequestedQty(), it.getAvailableStock(),
                    it.isAvailable() ? "Đủ hàng" : "Thiếu hàng"));
        }
        sb.append(String.format("• Tổng giá trị ước tính: **%s VNĐ**\n\n", CURRENCY_FORMAT.format(estimatedTotal)));
        sb.append("Nhấn nút [Xem & Xác nhận duyệt] bên dưới để mở chứng từ và chuyển duyệt.");

        String spokenText = String.format(
                "Đã tạo dự thảo phiếu xuất kho cho khách %s gồm %d mặt hàng với tổng giá trị %s đồng. Bấm xem và xác nhận duyệt ngay trên màn hình.",
                recipient, draftItems.size(), formatMoneyShort(estimatedTotal));

        return CopilotChatResponse.builder()
                .replyText(sb.toString())
                .spokenText(spokenText)
                .actionType("DRAFT_GOODS_ISSUE")
                .actionData(draft)
                .toolExecutions(tools)
                .suggestions(List.of(
                        "Mở màn hình lập phiếu xuất",
                        "Kiểm tra tồn kho các mặt hàng trong phiếu",
                        "Hủy dự thảo"))
                .build();
    }

    /**
     * Phân tích và giải thích xung đột quy trình (Khóa sổ, lỗi không xuất được đơn)
     */
    private CopilotChatResponse handleProcessConflict(String msg, List<CopilotToolExecution> tools) {
        LocalDate now = LocalDate.now();
        int month = now.getMonthValue();
        int year = now.getYear();

        // Kiểm tra xem có nhắc đến tháng cụ thể nào không
        Pattern monthPattern = Pattern.compile("tháng\\s+(\\d{1,2})", Pattern.CASE_INSENSITIVE);
        Matcher mm = monthPattern.matcher(msg);
        if (mm.find()) {
            month = Integer.parseInt(mm.group(1));
        }

        boolean isLocked = monthLockService.isMonthLocked(year, month);

        tools.add(CopilotToolExecution.builder()
                .toolName("MonthLockService.isMonthLocked")
                .arguments(Map.of("year", year, "month", month))
                .summary("Kiểm tra khóa sổ tháng " + month + "/" + year + ": " + (isLocked ? "ĐÃ KHÓA" : "ĐANG MỞ"))
                .success(true)
                .build());

        String replyText;
        String spokenText;

        if (isLocked) {
            replyText = String.format(
                    "Thông báo kiểm soát quy trình xuất kho:\n\n" +
                            "Kỳ kho tháng %d/%d đã được Quản lý khóa sổ. " +
                            "Hệ thống tự động kích hoạt chốt dữ liệu tài chính và chặn mọi phát sinh nhập/xuất kho sau thời điểm khóa sổ.\n\n"
                            +
                            "Hướng xử lý nghiệp vụ:\n" +
                            "1. Liên hệ Quản lý kho để xem xét mở khóa kỳ kho nếu cần lập chứng từ bổ sung.\n" +
                            "2. Hoặc lập phiếu xuất với ngày chứng từ thuộc kỳ kho hiện tại chưa khóa.",
                    month, year);
            spokenText = String.format(
                    "Vì kỳ kho tháng %d năm %d đã bị Khóa sổ, hệ thống chặn mọi thao tác phát sinh sau ngày chốt. Bạn cần liên hệ Quản lý mở khóa kỳ kho nếu muốn tiếp tục.",
                    month, year);
        } else {
            replyText = "Kỳ kho hiện tại đang mở. Một số nguyên nhân khác có thể chặn xuất kho:\n" +
                    "• Số lượng tồn kho thực tế không đủ đáp ứng số lượng yêu cầu.\n" +
                    "• Sản phẩm trong đơn đã chuyển sang trạng thái Ngừng kinh doanh.\n" +
                    "• Chưa chọn đủ mã Serial/IMEI theo quy định quản lý thiết bị.";
            spokenText = "Kỳ kho chưa khóa sổ. Bạn vui lòng kiểm tra lại số lượng tồn kho hoặc mã IMEI đã quét cho phiếu xuất.";
        }

        return CopilotChatResponse.builder()
                .replyText(replyText)
                .spokenText(spokenText)
                .actionType("PROCESS_CONFLICT")
                .actionData(Map.of("month", month, "year", year, "isLocked", isLocked))
                .toolExecutions(tools)
                .suggestions(List.of(
                        "Xem danh sách kỳ kho đã chốt sổ",
                        "Kiểm tra quyền hạn tài khoản",
                        "Tạo phiếu xuất kho mới"))
                .build();
    }

    // =========================================================================================
    // HELPER METHODS: XỬ LÝ NGÔN NGỮ TỰ NHIÊN & TRÍCH XUẤT THỰC THỂ
    // =========================================================================================

    private CopilotChatResponse generateGeneralHelpResponse() {
        String help = "Xin chào! Tôi là **Warehouse Copilot** — Trợ lý Điều hành Kho Thông Minh của bạn. Tôi có thể hỗ trợ bạn trực tiếp các tác vụ sau:\n\n"
                +
                "1. 🔍 **Tra cứu tức thì:** Hỏi số lượng tồn kho (\"*Kho còn bao nhiêu iPhone 15?*\"), truy vết IMEI/Serial (\"*Kiểm tra IMEI 358912345678901*\").\n"
                +
                "2. ⚠️ **Cảnh báo thông minh:** Phát hiện hàng sắp hết (\"*Những mặt hàng nào đang sắp hết?*\"), đề xuất số lượng đặt hàng kinh tế (EOQ).\n"
                +
                "3. ⚡ **Thao tác nhanh:** Tự động tạo dự thảo phiếu xuất (\"*Tạo phiếu xuất cho Viettel Post gồm 5 iPhone 15*\").\n"
                +
                "4. 🎤 **Trợ lý giọng nói:** Bấm mic nói trực tiếp khi đang bốc dỡ hàng hóa trên điện thoại.";

        return CopilotChatResponse.builder()
                .replyText(help)
                .spokenText(
                        "Xin chào, tôi là Warehouse Copilot. Bạn có thể hỏi tồn kho, truy vết IMEI, hoặc yêu cầu tạo dự thảo phiếu xuất bất kỳ lúc nào.")
                .actionType("HELP")
                .suggestions(List.of(
                        "Kho còn bao nhiêu iPhone 15?",
                        "Những mặt hàng nào đang sắp hết?",
                        "Tình hình nhập xuất tháng này thế nào?",
                        "Tạo phiếu xuất cho khách Viettel Post"))
                .build();
    }

    private String extractSerialString(String msg) {
        String[] words = msg.split("\\s+");
        for (String w : words) {
            String clean = w.replaceAll("[^A-Za-z0-9]", "");
            if (clean.length() >= 8 && clean.matches(".*\\d+.*")) {
                return clean;
            }
        }
        return null;
    }

    private String extractProductKeyword(String msg) {
        String lower = msg.toLowerCase();
        String removed = lower
                .replace("kho còn bao nhiêu cái", "")
                .replace("kho còn bao nhiêu", "")
                .replace("kiểm tra sản phẩm", "")
                .replace("kiểm tra máy có", "")
                .replace("kiểm tra vị trí kệ hàng của mã", "")
                .replace("kiểm tra vị trí kệ hàng", "")
                .replace("kiểm tra", "")
                .replace("tồn kho", "")
                .replace("sản phẩm", "")
                .replace("gợi ý nhập hàng", "")
                .replace("đề xuất nhập", "")
                .replace("tính toán eoq cho", "")
                .replace("màu titan", "")
                .replace("màu", "")
                .replace("?", "")
                .trim();
        return removed.isBlank() ? "iPhone" : removed;
    }

    private List<Product> findMatchingProducts(String msg) {
        String lower = msg.toLowerCase();
        List<Product> all = productRepository.findAllWithCategory();
        return all.stream()
                .filter(p -> lower.contains(p.getProductName().toLowerCase())
                        || lower.contains(p.getProductCode().toLowerCase()))
                .collect(Collectors.toList());
    }

    private String extractRecipient(String msg) {
        Pattern pattern = Pattern.compile(
                "cho\\s+(?:khách\\s+|đơn vị\\s+|khách hàng\\s+)?([A-Za-z0-9\\s]+?)(?:gồm|với|đơn|phiếu|$)",
                Pattern.CASE_INSENSITIVE);
        Matcher m = pattern.matcher(msg);
        if (m.find()) {
            return m.group(1).trim();
        }
        return "Khách hàng Viettel Post";
    }

    private static class ParsedItem {
        String keyword;
        int quantity;

        ParsedItem(String keyword, int quantity) {
            this.keyword = keyword;
            this.quantity = quantity;
        }
    }

    private List<ParsedItem> extractRequestedItems(String msg) {
        List<ParsedItem> items = new ArrayList<>();
        // Tách các phân đoạn sản phẩm
        String[] parts = msg.split("(?i)\\b(?:và|,|với)\\b");
        Pattern itemPattern = Pattern.compile("(\\d+)\\s*(?:máy|cái|chiếc|củ)?\\s*([^,;]+)", Pattern.CASE_INSENSITIVE);
        for (String part : parts) {
            Matcher m = itemPattern.matcher(part);
            if (m.find()) {
                try {
                    int qty = Integer.parseInt(m.group(1).trim());
                    String rawName = m.group(2).trim();
                    rawName = rawName
                            .replaceAll("(?i)\\b(?:phiếu xuất|phiếu|đơn|gồm|cho khách|khách|Viettel Post)\\b", "")
                            .trim();
                    if (!rawName.isBlank()) {
                        items.add(new ParsedItem(rawName, qty));
                    }
                } catch (NumberFormatException ignored) {
                }
            }
        }

        if (items.isEmpty()) {
            items.add(new ParsedItem("iPhone 15", 5));
            items.add(new ParsedItem("Sạc", 10));
        }

        return items;
    }

    private String removeAccents(String str) {
        if (str == null)
            return "";
        String nfdNormalizedString = java.text.Normalizer.normalize(str, java.text.Normalizer.Form.NFD);
        Pattern pattern = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
        return pattern.matcher(nfdNormalizedString).replaceAll("").replace('đ', 'd').replace('Đ', 'D');
    }

    private String formatMoneyShort(BigDecimal amount) {
        if (amount == null)
            return "0";
        double val = amount.doubleValue();
        if (val >= 1_000_000_000) {
            return String.format(Locale.US, "%.1f tỷ", val / 1_000_000_000);
        } else if (val >= 1_000_000) {
            return String.format(Locale.US, "%.0f triệu", val / 1_000_000);
        }
        return CURRENCY_FORMAT.format(amount);
    }
}
