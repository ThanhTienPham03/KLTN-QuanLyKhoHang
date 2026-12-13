package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.*;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.*;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class GoodsIssueService {

    private final GoodsIssueRepository goodsIssueRepository;
    private final ProductRepository productRepository;
    private final ProductSerialRepository productSerialRepository;
    private final InventoryTransactionRepository inventoryTransactionRepository;
    private final MonthlyClosingService monthlyClosingService;
    private final WarehouseEventPublisher eventPublisher;

    public GoodsIssueService(GoodsIssueRepository goodsIssueRepository,
                             ProductRepository productRepository,
                             ProductSerialRepository productSerialRepository,
                             InventoryTransactionRepository inventoryTransactionRepository,
                             MonthlyClosingService monthlyClosingService,
                             WarehouseEventPublisher eventPublisher) {
        this.goodsIssueRepository = goodsIssueRepository;
        this.productRepository = productRepository;
        this.productSerialRepository = productSerialRepository;
        this.inventoryTransactionRepository = inventoryTransactionRepository;
        this.monthlyClosingService = monthlyClosingService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<GoodsIssueResponse> getAllIssues(ReceiptStatus status) {
        List<GoodsIssue> list = (status != null)
                ? goodsIssueRepository.findByStatusWithDetailsOrderByIssueDateDesc(status)
                : goodsIssueRepository.findAllWithDetailsOrderByIssueDateDesc();
        return list.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public GoodsIssueResponse getIssueById(Long id) {
        GoodsIssue issue = goodsIssueRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu xuất kho với ID: " + id));
        return mapToResponse(issue);
    }

    @Transactional
    public GoodsIssueResponse createIssue(GoodsIssueRequest req, Employee currentUser) {
        LocalDateTime now = LocalDateTime.now();
        if (monthlyClosingService.isMonthClosed(now.getYear(), now.getMonthValue())) {
            throw new BadRequestException("Kỳ kho tháng " + now.getMonthValue() + "/" + now.getYear() + " đã bị KHÓA SỔ! Không thể lập phiếu xuất kho.");
        }

        String code = generateCode();

        GoodsIssue issue = GoodsIssue.builder()
                .issueCode(code)
                .recipient(req.getRecipient())
                .createdBy(currentUser)
                .status(ReceiptStatus.CHO_DUYET)
                .issueDate(LocalDateTime.now())
                .note(req.getNote())
                .details(new ArrayList<>())
                .build();

        List<List<ProductSerial>> serialsPerDetail = new ArrayList<>();
        Set<String> uniqueSerialsInIssue = new HashSet<>();

        for (ReceiptDetailRequest itemReq : req.getDetails()) {
            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm ID: " + itemReq.getProductId()));

            if (!product.isActive() || product.getStatus() == ProductStatus.NGUNG_BAN) {
                throw new BadRequestException("Sản phẩm '" + product.getProductName() +
                        "' (SKU: " + product.getProductCode() + ") đã NGỪNG BÁN, không thể tạo phiếu xuất kho!");
            }

            int pendingReserved = goodsIssueRepository.sumQuantityByProductIdAndIssueStatus(product.getId(), ReceiptStatus.CHO_DUYET);
            int availableStock = (product.getStock() != null ? product.getStock() : 0) - pendingReserved;
            if (availableStock < itemReq.getQuantity()) {
                throw new BadRequestException("Sản phẩm '" + product.getProductName() +
                        "' không đủ tồn kho khả dụng để xuất (Khả dụng: " + Math.max(0, availableStock) +
                        ", Yêu cầu: " + itemReq.getQuantity() + ")!");
            }

            BigDecimal unitCost = itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : product.getUnitPrice();
            BigDecimal lineTotal = unitCost.multiply(BigDecimal.valueOf(itemReq.getQuantity()));

            GoodsIssueDetail detail = GoodsIssueDetail.builder()
                    .goodsIssue(issue)
                    .product(product)
                    .quantity(itemReq.getQuantity())
                    .unitCost(unitCost)
                    .lineTotal(lineTotal)
                    .serials(new ArrayList<>())
                    .build();

            List<ProductSerial> validatedSerials = Collections.emptyList();
            if (product.getTrackingType() == TrackingType.SERIAL) {
                if (itemReq.getImeiSerials() == null || itemReq.getImeiSerials().size() != itemReq.getQuantity()) {
                    throw new BadRequestException("Sản phẩm '" + product.getProductName() +
                            "' yêu cầu chọn đúng " + itemReq.getQuantity() + " số Serial/IMEI để xuất!");
                }

                List<String> cleanSerials = itemReq.getImeiSerials().stream()
                        .filter(Objects::nonNull)
                        .map(s -> s.trim().toUpperCase())
                        .filter(s -> !s.isEmpty())
                        .collect(Collectors.toList());

                if (cleanSerials.size() != itemReq.getQuantity()) {
                    throw new BadRequestException("Danh sách Serial/IMEI không hợp lệ hoặc thiếu so với số lượng yêu cầu!");
                }

                Set<String> uniqueSerials = new HashSet<>(cleanSerials);
                if (uniqueSerials.size() != cleanSerials.size()) {
                    throw new BadRequestException("Danh sách Serial/IMEI xuất kho có chứa mã bị trùng lặp!");
                }
                for (String sn : cleanSerials) {
                    if (!uniqueSerialsInIssue.add(sn)) {
                        throw new BadRequestException("Serial/IMEI '" + sn + "' bị trùng lặp giữa các dòng trong cùng phiếu xuất!");
                    }
                }

                List<ProductSerial> serialEntities = productSerialRepository.findBySerialNumberInForUpdate(cleanSerials);
                if (serialEntities.size() != cleanSerials.size()) {
                    throw new BadRequestException("Có số Serial/IMEI không tìm thấy trong hệ thống!");
                }

                for (ProductSerial ps : serialEntities) {
                    if (ps.getStatus() != ImeiStatus.IN_STOCK) {
                        throw new BadRequestException("Serial/IMEI '" + ps.getSerialNumber() +
                                "' hiện không có sẵn trong kho (Trạng thái: " + ps.getStatus() + ")!");
                    }
                    if (!ps.getProduct().getId().equals(product.getId())) {
                        throw new BadRequestException("Serial/IMEI '" + ps.getSerialNumber() +
                                "' không thuộc về sản phẩm '" + product.getProductName() + "'!");
                    }
                }
                validatedSerials = serialEntities;
            }

            issue.getDetails().add(detail);
            serialsPerDetail.add(validatedSerials);
        }

        // Lưu GoodsIssue & GoodsIssueDetail trước khi gán issueDetail vào managed ProductSerial
        // để tránh Hibernate TransientPropertyValueException khi auto-flush trong vòng lặp hoặc trước khi flush detail.
        GoodsIssue saved = goodsIssueRepository.save(issue);

        List<ProductSerial> serialsToUpdate = new ArrayList<>();
        for (int i = 0; i < saved.getDetails().size(); i++) {
            GoodsIssueDetail savedDetail = saved.getDetails().get(i);
            List<ProductSerial> serials = serialsPerDetail.get(i);
            for (ProductSerial ps : serials) {
                ps.setStatus(ImeiStatus.PENDING_OUT);
                ps.setIssueDetail(savedDetail);
                savedDetail.getSerials().add(ps);
                serialsToUpdate.add(ps);
            }
        }
        if (!serialsToUpdate.isEmpty()) {
            productSerialRepository.saveAll(serialsToUpdate);
        }
        publishEvent(
                "ISSUE_CREATED",
                "ISSUE",
                saved.getId(),
                saved.getIssueCode(),
                saved.getStatus().name(),
                "Phiếu xuất kho " + saved.getIssueCode() + " vừa được tạo (chờ duyệt)",
                currentUser
        );
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsIssueResponse confirmIssue(Long id, Employee approver) {
        GoodsIssue issue = goodsIssueRepository.findByIdWithDetailsForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu xuất kho với ID: " + id));

        LocalDateTime now = LocalDateTime.now();
        int issueYear = issue.getIssueDate() != null ? issue.getIssueDate().getYear() : now.getYear();
        int issueMonth = issue.getIssueDate() != null ? issue.getIssueDate().getMonthValue() : now.getMonthValue();
        if (monthlyClosingService.isMonthClosed(issueYear, issueMonth)
                || monthlyClosingService.isMonthClosed(now.getYear(), now.getMonthValue())) {
            throw new BadRequestException("Kỳ kho hiện tại hoặc kỳ của phiếu đã bị KHÓA SỔ! Không thể thực hiện xuất kho.");
        }

        if (issue.getStatus() != ReceiptStatus.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể xác nhận phiếu đang ở trạng thái chờ duyệt!");
        }

        issue.setStatus(ReceiptStatus.DA_DUYET);
        issue.setConfirmedBy(approver);
        issue.setConfirmedAt(LocalDateTime.now());

        List<ProductSerial> serialsToUpdate = new ArrayList<>();
        List<InventoryTransaction> transactionsToSave = new ArrayList<>();

        for (GoodsIssueDetail detail : issue.getDetails()) {
            Product product = detail.getProduct();

            if (product != null && (!product.isActive() || product.getStatus() == ProductStatus.NGUNG_BAN)) {
                throw new BadRequestException("Sản phẩm '" + product.getProductName() +
                        "' (SKU: " + product.getProductCode() + ") đã NGỪNG BÁN, không thể hoàn tất xuất kho!");
            }

            // Giảm số lượng tồn kho bằng atomic UPDATE có điều kiện stock >= quantity
            int updatedRows = productRepository.decreaseStockIfSufficient(product.getId(), detail.getQuantity());
            if (updatedRows == 0) {
                throw new BadRequestException("Không thể duyệt phiếu: Sản phẩm '" + product.getProductName() +
                        "' không còn đủ tồn kho!");
            }

            // Cập nhật trạng thái Serial sang EXPORTED
            for (ProductSerial ps : detail.getSerials()) {
                if (ps.getStatus() != ImeiStatus.PENDING_OUT
                        || ps.getIssueDetail() == null
                        || !detail.getId().equals(ps.getIssueDetail().getId())) {
                    throw new BadRequestException("Serial/IMEI '" + ps.getSerialNumber()
                            + "' không còn ở trạng thái chờ xuất hợp lệ cho phiếu này!");
                }
                ps.setStatus(ImeiStatus.EXPORTED);
                serialsToUpdate.add(ps);

                // Ghi nhận Thẻ kho cho Serial
                transactionsToSave.add(InventoryTransaction.builder()
                        .product(product)
                        .employee(approver)
                        .issueDetail(detail)
                        .serial(ps)
                        .transactionType(TransactionType.ISSUE)
                        .quantityChange(-1)
                        .transactionDate(LocalDateTime.now())
                        .referenceCode(issue.getIssueCode())
                        .build());
            }

            if (product.getTrackingType() == TrackingType.QUANTITY) {
                transactionsToSave.add(InventoryTransaction.builder()
                        .product(product)
                        .employee(approver)
                        .issueDetail(detail)
                        .transactionType(TransactionType.ISSUE)
                        .quantityChange(-detail.getQuantity())
                        .transactionDate(LocalDateTime.now())
                        .referenceCode(issue.getIssueCode())
                        .build());
            }
        }

        // Batch save — một lần duy nhất thay vì N lần trong vòng lặp
        productSerialRepository.saveAll(serialsToUpdate);
        inventoryTransactionRepository.saveAll(transactionsToSave);

        GoodsIssue saved = goodsIssueRepository.save(issue);
        publishEvent(
                "ISSUE_APPROVED",
                "ISSUE",
                saved.getId(),
                saved.getIssueCode(),
                saved.getStatus().name(),
                "Phiếu xuất kho " + saved.getIssueCode() + " đã được duyệt xuất kho",
                approver
        );
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsIssueResponse cancelIssue(Long id) {
        GoodsIssue issue = goodsIssueRepository.findByIdWithDetailsForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu xuất kho với ID: " + id));

        int issueYear = issue.getIssueDate() != null ? issue.getIssueDate().getYear() : LocalDateTime.now().getYear();
        int issueMonth = issue.getIssueDate() != null ? issue.getIssueDate().getMonthValue() : LocalDateTime.now().getMonthValue();
        if (monthlyClosingService.isMonthClosed(issueYear, issueMonth)) {
            throw new BadRequestException("Kỳ kho tháng " + issueMonth + "/" + issueYear + " đã bị KHÓA SỔ! Không thể hủy phiếu trong kỳ đã chốt.");
        }

        if (issue.getStatus() != ReceiptStatus.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể từ chối phiếu đang ở trạng thái chờ duyệt!");
        }

        issue.setStatus(ReceiptStatus.TU_CHOI);

        // Trả lại trạng thái IN_STOCK cho các Serial — dùng saveAll() thay vì loop save()
        List<ProductSerial> serialsToRestore = new ArrayList<>();
        for (GoodsIssueDetail detail : issue.getDetails()) {
            for (ProductSerial ps : detail.getSerials()) {
                ps.setStatus(ImeiStatus.IN_STOCK);
                ps.setIssueDetail(null);
                serialsToRestore.add(ps);
            }
            detail.getSerials().clear();
        }
        productSerialRepository.saveAll(serialsToRestore);

        GoodsIssue saved = goodsIssueRepository.save(issue);
        publishEvent(
                "ISSUE_CANCELLED",
                "ISSUE",
                saved.getId(),
                saved.getIssueCode(),
                saved.getStatus().name(),
                "Phiếu xuất kho " + saved.getIssueCode() + " đã bị từ chối/hủy",
                null
        );
        return mapToResponse(saved);
    }

    private void publishEvent(String eventType, String entityType, Long entityId, String refCode, String status, String message, Employee actor) {
        if (eventPublisher != null) {
            eventPublisher.publish(eventType, entityType, entityId, refCode, status, message, actor);
        }
    }

    private String generateCode() {
        LocalDate today = LocalDate.now();
        String prefix = "PX-" + today.format(DateTimeFormatter.ofPattern("yyMMdd")) + "-";
        long seq = goodsIssueRepository.countByDate(today.atStartOfDay(), today.plusDays(1).atStartOfDay()) + 1;
        String candidate = prefix + String.format("%04d", seq);
        while (goodsIssueRepository.existsByIssueCode(candidate)) {
            seq++;
            candidate = prefix + String.format("%04d", seq);
        }
        return candidate;
    }

    private GoodsIssueResponse mapToResponse(GoodsIssue issue) {
        BigDecimal totalAmount = BigDecimal.ZERO;
        int totalQty = 0;

        List<ReceiptDetailResponse> detailResponses = new ArrayList<>();
        if (issue.getDetails() != null) {
            for (GoodsIssueDetail d : issue.getDetails()) {
                if (d.getLineTotal() != null) {
                    totalAmount = totalAmount.add(d.getLineTotal());
                }
                totalQty += (d.getQuantity() != null ? d.getQuantity() : 0);

                List<String> serials = (d.getSerials() != null)
                        ? d.getSerials().stream().map(ProductSerial::getSerialNumber).collect(Collectors.toList())
                        : Collections.emptyList();

                detailResponses.add(ReceiptDetailResponse.builder()
                        .id(d.getId())
                        .productId(d.getProduct().getId())
                        .productSku(d.getProduct().getProductCode())
                        .productName(d.getProduct().getProductName())
                        .quantity(d.getQuantity())
                        .unitPrice(d.getUnitCost())
                        .totalPrice(d.getLineTotal())
                        .imeiSerials(serials)
                        .build());
            }
        }

        return GoodsIssueResponse.builder()
                .id(issue.getId())
                .issueCode(issue.getIssueCode())
                .recipient(issue.getRecipient())
                .createdById(issue.getCreatedBy() != null ? issue.getCreatedBy().getId() : null)
                .createdByName(issue.getCreatedBy() != null ? issue.getCreatedBy().getFullName() : null)
                .confirmedById(issue.getConfirmedBy() != null ? issue.getConfirmedBy().getId() : null)
                .confirmedByName(issue.getConfirmedBy() != null ? issue.getConfirmedBy().getFullName() : null)
                .status(issue.getStatus())
                .issueDate(issue.getIssueDate())
                .confirmedAt(issue.getConfirmedAt())
                .note(issue.getNote())
                .totalAmount(totalAmount)
                .totalQuantity(totalQty)
                .details(detailResponses)
                .build();
    }
}
