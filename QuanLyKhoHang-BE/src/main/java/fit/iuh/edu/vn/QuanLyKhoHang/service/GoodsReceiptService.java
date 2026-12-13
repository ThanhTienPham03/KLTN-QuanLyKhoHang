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
public class GoodsReceiptService {

    private final GoodsReceiptRepository goodsReceiptRepository;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final ProductSerialRepository productSerialRepository;
    private final InventoryTransactionRepository inventoryTransactionRepository;
    private final CategoryRepository categoryRepository;
    private final EmployeeRepository employeeRepository;
    private final MonthlyClosingService monthlyClosingService;
    private final WarehouseEventPublisher eventPublisher;

    public GoodsReceiptService(GoodsReceiptRepository goodsReceiptRepository,
                               ProductRepository productRepository,
                               SupplierRepository supplierRepository,
                               ProductSerialRepository productSerialRepository,
                               InventoryTransactionRepository inventoryTransactionRepository,
                               CategoryRepository categoryRepository,
                               EmployeeRepository employeeRepository,
                               MonthlyClosingService monthlyClosingService,
                               WarehouseEventPublisher eventPublisher) {
        this.goodsReceiptRepository = goodsReceiptRepository;
        this.productRepository = productRepository;
        this.supplierRepository = supplierRepository;
        this.productSerialRepository = productSerialRepository;
        this.inventoryTransactionRepository = inventoryTransactionRepository;
        this.categoryRepository = categoryRepository;
        this.employeeRepository = employeeRepository;
        this.monthlyClosingService = monthlyClosingService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<GoodsReceiptResponse> getAllReceipts(ReceiptStatus status) {
        List<GoodsReceipt> list = (status != null)
                ? goodsReceiptRepository.findByStatusWithDetailsOrderByReceiptDateDesc(status)
                : goodsReceiptRepository.findAllWithDetailsOrderByReceiptDateDesc();
        return list.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public GoodsReceiptResponse getReceiptById(Long id) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + id));
        return mapToResponse(receipt);
    }

    @Transactional
    public GoodsReceiptResponse createReceipt(GoodsReceiptRequest req, Employee currentUser) {
        LocalDateTime now = LocalDateTime.now();
        if (monthlyClosingService.isMonthClosed(now.getYear(), now.getMonthValue())) {
            throw new BadRequestException("Kỳ kho tháng " + now.getMonthValue() + "/" + now.getYear() + " đã bị KHÓA SỔ! Không thể lập phiếu nhập kho.");
        }
        // 1. Tìm nhà cung cấp theo ID hoặc tên — không tự tạo fallback
        Supplier supplier = null;
        if (req.getSupplierId() != null) {
            supplier = supplierRepository.findById(req.getSupplierId()).orElse(null);
        }
        if (supplier == null && req.getSupplierName() != null && !req.getSupplierName().trim().isEmpty()) {
            List<Supplier> matched = supplierRepository.findBySupplierNameContainingIgnoreCase(req.getSupplierName().trim());
            if (!matched.isEmpty()) {
                supplier = matched.get(0);
            }
        }
        if (supplier == null) {
            throw new BadRequestException("Nhà cung cấp không hợp lệ. Vui lòng chọn nhà cung cấp từ danh sách có sẵn hoặc tạo mới trước khi lập phiếu nhập kho!");
        }

        // 2. Fallback nhân viên nếu null
        if (currentUser == null) {
            currentUser = employeeRepository.findAll().stream().findFirst().orElse(null);
        }

        String code = generateCode();

        GoodsReceipt receipt = GoodsReceipt.builder()
                .receiptCode(code)
                .supplier(supplier)
                .createdBy(currentUser)
                .receiptDate(LocalDateTime.now())
                .status(ReceiptStatus.CHO_DUYET)
                .note(req.getNote())
                .details(new ArrayList<>())
                .build();

        if (req.getDetails() == null || req.getDetails().isEmpty()) {
            throw new BadRequestException("Phiếu nhập kho phải có ít nhất một mặt hàng!");
        }

        Set<String> uniqueSerialsInRequest = new HashSet<>();
        for (ReceiptDetailRequest itemReq : req.getDetails()) {
            // 3. Tự động tìm sản phẩm theo ID hoặc SKU hoặc Tên
            Product product = null;
            if (itemReq.getProductId() != null) {
                product = productRepository.findById(itemReq.getProductId()).orElse(null);
            }
            if (product == null && itemReq.getSku() != null && !itemReq.getSku().trim().isEmpty()) {
                product = productRepository.findByProductCode(itemReq.getSku().trim()).orElse(null);
            }
            if (product == null && itemReq.getProductName() != null && !itemReq.getProductName().trim().isEmpty()) {
                List<Product> search = productRepository.searchByKeywordWithCategory(itemReq.getProductName().trim());
                if (!search.isEmpty()) {
                    product = search.get(0);
                }
            }
            if (product != null && (!product.isActive() || product.getStatus() == ProductStatus.NGUNG_BAN)) {
                throw new BadRequestException("Sản phẩm '" + product.getProductName() +
                        "' (SKU: " + product.getProductCode() + ") đã NGỪNG BÁN, không thể tạo phiếu nhập kho!");
            }
            if (product == null) {
                // Tự động thêm sản phẩm mới vào DB nếu chưa có
                Category defaultCat = categoryRepository.findAll().stream().findFirst().orElseGet(() -> {
                    Category cat = Category.builder().categoryCode("CAT-GEN").categoryName("Thiết bị chung").active(true).build();
                    return categoryRepository.save(cat);
                });
                String sku = itemReq.getSku() != null && !itemReq.getSku().trim().isEmpty()
                        ? itemReq.getSku().trim()
                        : ("SP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
                String pName = itemReq.getProductName() != null && !itemReq.getProductName().trim().isEmpty()
                        ? itemReq.getProductName().trim()
                        : sku;
                product = Product.builder()
                        .productCode(sku)
                        .productName(pName)
                        .category(defaultCat)
                        .trackingType((itemReq.getImeiSerials() != null && !itemReq.getImeiSerials().isEmpty()) ? TrackingType.SERIAL : TrackingType.QUANTITY)
                        .stock(0)
                        .active(true)
                        .unit("Cái")
                        .unitPrice(itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : BigDecimal.valueOf(1000000))
                        .build();
                product = productRepository.save(product);
            }

            BigDecimal unitCost = itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : (product.getUnitPrice() != null ? product.getUnitPrice() : BigDecimal.ZERO);
            BigDecimal lineTotal = unitCost.multiply(BigDecimal.valueOf(itemReq.getQuantity()));

            GoodsReceiptDetail detail = GoodsReceiptDetail.builder()
                    .goodsReceipt(receipt)
                    .product(product)
                    .quantity(itemReq.getQuantity())
                    .unitCost(unitCost)
                    .lineTotal(lineTotal)
                    .serials(new ArrayList<>())
                    .build();

            // Nếu người tạo gửi kèm danh sách IMEI ngay từ Bước 1
            if (itemReq.getImeiSerials() != null && !itemReq.getImeiSerials().isEmpty()) {
                for (String sn : itemReq.getImeiSerials()) {
                    if (sn == null) continue;
                    String cleanSn = sn.trim().toUpperCase();
                    if (cleanSn.isEmpty()) continue;
                    if (!uniqueSerialsInRequest.add(cleanSn)) {
                        throw new BadRequestException("Mã Serial/IMEI '" + cleanSn + "' bị trùng lặp trong phiếu nhập kho!");
                    }
                    if (productSerialRepository.existsBySerialNumber(cleanSn)) {
                        throw new BadRequestException("Mã Serial/IMEI '" + cleanSn + "' đã tồn tại trong hệ thống kho!");
                    }
                    ProductSerial ps = ProductSerial.builder()
                            .product(product)
                            .serialNumber(cleanSn)
                            .receiptDetail(detail)
                            .status(ImeiStatus.PENDING_IN)
                            .build();
                    detail.getSerials().add(ps);
                }
                if (product.getTrackingType() == TrackingType.SERIAL && detail.getSerials().size() > itemReq.getQuantity()) {
                    throw new BadRequestException("Số lượng mã Serial/IMEI (" + detail.getSerials().size()
                            + ") vượt quá số lượng nhập (" + itemReq.getQuantity() + ") của sản phẩm '" + product.getProductName() + "'!");
                }
            }

            receipt.getDetails().add(detail);
        }

        GoodsReceipt saved = goodsReceiptRepository.save(receipt);
        publishEvent(
                "RECEIPT_CREATED",
                "RECEIPT",
                saved.getId(),
                saved.getReceiptCode(),
                saved.getStatus().name(),
                "Phiếu nhập kho " + saved.getReceiptCode() + " vừa được tạo (chờ duyệt)",
                currentUser
        );
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsReceiptResponse approveStage1(Long id, Employee approver) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetailsForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + id));

        int rYear = receipt.getReceiptDate() != null ? receipt.getReceiptDate().getYear() : LocalDateTime.now().getYear();
        int rMonth = receipt.getReceiptDate() != null ? receipt.getReceiptDate().getMonthValue() : LocalDateTime.now().getMonthValue();
        if (monthlyClosingService.isMonthClosed(rYear, rMonth)) {
            throw new BadRequestException("Kỳ kho tháng " + rMonth + "/" + rYear + " đã bị KHÓA SỔ! Không thể duyệt kế hoạch nhập kho.");
        }

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể phê duyệt kế hoạch cho phiếu đang ở trạng thái chờ duyệt!");
        }

        // Kiểm tra không cho duyệt nếu có sản phẩm đã ngừng bán
        for (GoodsReceiptDetail detail : receipt.getDetails()) {
            Product product = detail.getProduct();
            if (product != null && (!product.isActive() || product.getStatus() == ProductStatus.NGUNG_BAN)) {
                throw new BadRequestException("Sản phẩm '" + product.getProductName() +
                        "' (SKU: " + product.getProductCode() + ") đã NGỪNG BÁN, không thể duyệt kế hoạch nhập kho!");
            }
        }

        receipt.setStatus(ReceiptStatus.CHO_NHAP_IMEI);
        receipt.setConfirmedBy(approver);
        receipt.setConfirmedAt(LocalDateTime.now());

        GoodsReceipt saved = goodsReceiptRepository.save(receipt);
        publishEvent(
                "RECEIPT_STAGE1_APPROVED",
                "RECEIPT",
                saved.getId(),
                saved.getReceiptCode(),
                saved.getStatus().name(),
                "Phiếu nhập " + saved.getReceiptCode() + " đã duyệt kế hoạch — sẵn sàng nạp IMEI",
                approver
        );
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsReceiptResponse updateReceiptSerials(Long receiptId, List<ReceiptDetailRequest> details) {
        return updateReceiptSerials(receiptId, details, null);
    }

    @Transactional
    public GoodsReceiptResponse updateReceiptSerials(Long receiptId, List<ReceiptDetailRequest> details, Employee currentUser) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetailsForUpdate(receiptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + receiptId));

        int rYear = receipt.getReceiptDate() != null ? receipt.getReceiptDate().getYear() : LocalDateTime.now().getYear();
        int rMonth = receipt.getReceiptDate() != null ? receipt.getReceiptDate().getMonthValue() : LocalDateTime.now().getMonthValue();
        if (monthlyClosingService.isMonthClosed(rYear, rMonth)) {
            throw new BadRequestException("Kỳ kho tháng " + rMonth + "/" + rYear + " đã bị KHÓA SỔ! Không thể cập nhật mã Serial cho phiếu này.");
        }

        if (receipt.getStatus() == ReceiptStatus.DA_DUYET || receipt.getStatus() == ReceiptStatus.TU_CHOI) {
            throw new BadRequestException("Không thể cập nhật mã Serial cho phiếu đã hoàn tất hoặc đã bị hủy!");
        }

        // Cập nhật mã Serial/IMEI cho từng detail
        for (ReceiptDetailRequest reqItem : details) {
            GoodsReceiptDetail targetDetail = receipt.getDetails().stream()
                    .filter(d -> d.getProduct().getProductCode().equalsIgnoreCase(reqItem.getSku())
                            || d.getProduct().getId().equals(reqItem.getProductId()))
                    .findFirst()
                    .orElse(null);

            if (targetDetail != null && reqItem.getImeiSerials() != null) {
                // Xóa danh sách cũ của detail này và flush trước khi insert lại để tránh đụng unique index
                productSerialRepository.deleteAll(targetDetail.getSerials());
                targetDetail.getSerials().clear();
                productSerialRepository.flush();

                Set<String> uniqueSerials = new HashSet<>();
                for (String sn : reqItem.getImeiSerials()) {
                    if (sn == null) continue;
                    String cleanSn = sn.trim().toUpperCase();
                    if (cleanSn.isEmpty()) continue;

                    if (!uniqueSerials.add(cleanSn)) {
                        throw new BadRequestException("Mã Serial/IMEI '" + cleanSn + "' bị trùng lặp trong danh sách nạp!");
                    }

                    // Kiểm tra xem Serial này đã có trong kho chưa (trừ khi đang thuộc chính phiếu này)
                    Optional<ProductSerial> existing = productSerialRepository.findBySerialNumber(cleanSn);
                    if (existing.isPresent()) {
                        ProductSerial ps = existing.get();
                        boolean isSameDetail = ps.getReceiptDetail() != null && ps.getReceiptDetail().getId().equals(targetDetail.getId());
                        if (!isSameDetail) {
                            throw new BadRequestException("Mã Serial/IMEI '" + cleanSn + "' đã tồn tại trong hệ thống kho hoặc thuộc thiết bị khác!");
                        }
                    }

                    ProductSerial newPs = ProductSerial.builder()
                            .product(targetDetail.getProduct())
                            .serialNumber(cleanSn)
                            .receiptDetail(targetDetail)
                            .status(ImeiStatus.PENDING_IN)
                            .build();
                    targetDetail.getSerials().add(newPs);
                }
                if (targetDetail.getProduct().getTrackingType() == TrackingType.SERIAL
                        && targetDetail.getSerials().size() > targetDetail.getQuantity()) {
                    throw new BadRequestException("Số lượng mã Serial/IMEI (" + targetDetail.getSerials().size()
                            + ") vượt quá số lượng phiếu (" + targetDetail.getQuantity() + ")!");
                }
            }
        }

        GoodsReceipt saved = goodsReceiptRepository.save(receipt);
        publishEvent(
                "RECEIPT_IMEIS_UPDATED",
                "RECEIPT",
                saved.getId(),
                saved.getReceiptCode(),
                saved.getStatus().name(),
                "Phiếu nhập " + saved.getReceiptCode() + " vừa cập nhật danh sách Serial/IMEI",
                currentUser
        );
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsReceiptResponse confirmReceipt(Long id, Employee approver) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetailsForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + id));

        LocalDateTime now = LocalDateTime.now();
        int rYear = receipt.getReceiptDate() != null ? receipt.getReceiptDate().getYear() : now.getYear();
        int rMonth = receipt.getReceiptDate() != null ? receipt.getReceiptDate().getMonthValue() : now.getMonthValue();
        if (monthlyClosingService.isMonthClosed(rYear, rMonth)
                || monthlyClosingService.isMonthClosed(now.getYear(), now.getMonthValue())) {
            throw new BadRequestException("Kỳ kho hiện tại hoặc kỳ của phiếu đã bị KHÓA SỔ! Không thể thực hiện nhập kho.");
        }

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET && receipt.getStatus() != ReceiptStatus.CHO_NHAP_IMEI) {
            throw new BadRequestException("Chỉ có thể xác nhận phiếu đang ở trạng thái chờ duyệt hoặc chờ nạp IMEI!");
        }

        if (receipt.getStatus() == ReceiptStatus.CHO_DUYET
                && (approver == null || approver.getRole() != Role.QUAN_LY_KHO)) {
            throw new BadRequestException("Phiếu nhập kho đang ở trạng thái Chờ duyệt. Cần Quản lý kho phê duyệt kế hoạch (Bước 1) trước khi hoàn tất nhập kho!");
        }

        // Kiểm tra tính đầy đủ của Serial/IMEI đối với các sản phẩm quản lý Serial
        for (GoodsReceiptDetail detail : receipt.getDetails()) {
            Product product = detail.getProduct();
            if (product != null && (!product.isActive() || product.getStatus() == ProductStatus.NGUNG_BAN)) {
                throw new BadRequestException("Sản phẩm '" + product.getProductName() +
                        "' (SKU: " + product.getProductCode() + ") đã NGỪNG BÁN, không thể hoàn tất nhập kho!");
            }
            int requiredQty = detail.getQuantity() != null ? detail.getQuantity() : 0;
            int serialCount = detail.getSerials() != null ? detail.getSerials().size() : 0;
            if (product.getTrackingType() == TrackingType.SERIAL && serialCount != requiredQty) {
                throw new BadRequestException("Sản phẩm '" + product.getProductName() + "' (SKU: " + product.getProductCode()
                        + ") yêu cầu đúng " + requiredQty + " mã Serial/IMEI nhưng hiện tại đang có " + serialCount + " mã. Vui lòng kiểm tra lại trước khi hoàn tất nhập kho!");
            }
        }

        receipt.setStatus(ReceiptStatus.DA_DUYET);
        if (approver != null) {
            receipt.setConfirmedBy(approver);
        }
        receipt.setConfirmedAt(LocalDateTime.now());

        Employee recordEmployee = (approver != null) ? approver : receipt.getCreatedBy();
        List<ProductSerial> serialsToUpdate = new ArrayList<>();
        List<InventoryTransaction> transactionsToSave = new ArrayList<>();

        for (GoodsReceiptDetail detail : receipt.getDetails()) {
            Product product = detail.getProduct();

            // Tăng số lượng tồn kho — dùng atomic UPDATE duy nhất để tránh race condition
            // KHÔNG gọi productRepository.save(product) sau đây để tránh ghi đè giá trị cũ trong RAM
            productRepository.increaseStock(product.getId(), detail.getQuantity());

            // Cập nhật trạng thái Serials sang IN_STOCK
            for (ProductSerial ps : detail.getSerials()) {
                ps.setStatus(ImeiStatus.IN_STOCK);
                serialsToUpdate.add(ps);

                // Ghi nhận Thẻ kho cho từng Serial
                transactionsToSave.add(InventoryTransaction.builder()
                        .product(product)
                        .employee(recordEmployee)
                        .receiptDetail(detail)
                        .serial(ps)
                        .transactionType(TransactionType.RECEIPT)
                        .quantityChange(1)
                        .transactionDate(LocalDateTime.now())
                        .referenceCode(receipt.getReceiptCode())
                        .build());
            }

            // Nếu sản phẩm quản lý theo số lượng thông thường (không quản lý Serial riêng lẻ)
            if (product.getTrackingType() == TrackingType.QUANTITY && detail.getSerials().isEmpty()) {
                transactionsToSave.add(InventoryTransaction.builder()
                        .product(product)
                        .employee(recordEmployee)
                        .receiptDetail(detail)
                        .transactionType(TransactionType.RECEIPT)
                        .quantityChange(detail.getQuantity())
                        .transactionDate(LocalDateTime.now())
                        .referenceCode(receipt.getReceiptCode())
                        .build());
            }
        }

        // Batch save — một lần duy nhất thay vì N lần trong vòng lặp
        productSerialRepository.saveAll(serialsToUpdate);
        inventoryTransactionRepository.saveAll(transactionsToSave);

        GoodsReceipt saved = goodsReceiptRepository.save(receipt);
        publishEvent(
                "RECEIPT_COMPLETED",
                "RECEIPT",
                saved.getId(),
                saved.getReceiptCode(),
                saved.getStatus().name(),
                "Phiếu nhập " + saved.getReceiptCode() + " đã hoàn tất nhập kho & cập nhật tồn",
                approver
        );
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsReceiptResponse cancelReceipt(Long id) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetailsForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + id));

        int rYear = receipt.getReceiptDate() != null ? receipt.getReceiptDate().getYear() : LocalDateTime.now().getYear();
        int rMonth = receipt.getReceiptDate() != null ? receipt.getReceiptDate().getMonthValue() : LocalDateTime.now().getMonthValue();
        if (monthlyClosingService.isMonthClosed(rYear, rMonth)) {
            throw new BadRequestException("Kỳ kho tháng " + rMonth + "/" + rYear + " đã bị KHÓA SỔ! Không thể hủy phiếu trong kỳ đã chốt.");
        }

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET && receipt.getStatus() != ReceiptStatus.CHO_NHAP_IMEI) {
            throw new BadRequestException("Chỉ có thể hủy phiếu đang ở trạng thái chờ duyệt hoặc chờ nạp IMEI!");
        }

        receipt.setStatus(ReceiptStatus.TU_CHOI);
        // Xóa các ProductSerial đang ở trạng thái PENDING_IN
        for (GoodsReceiptDetail detail : receipt.getDetails()) {
            productSerialRepository.deleteAll(detail.getSerials());
            detail.getSerials().clear();
        }

        GoodsReceipt saved = goodsReceiptRepository.save(receipt);
        publishEvent(
                "RECEIPT_CANCELLED",
                "RECEIPT",
                saved.getId(),
                saved.getReceiptCode(),
                saved.getStatus().name(),
                "Phiếu nhập " + saved.getReceiptCode() + " đã bị từ chối/hủy",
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
        String prefix = "PN-" + today.format(DateTimeFormatter.ofPattern("yyMMdd")) + "-";
        long seq = goodsReceiptRepository.countByDate(today.atStartOfDay(), today.plusDays(1).atStartOfDay()) + 1;
        String candidate = prefix + String.format("%04d", seq);
        while (goodsReceiptRepository.existsByReceiptCode(candidate)) {
            seq++;
            candidate = prefix + String.format("%04d", seq);
        }
        return candidate;
    }

    private GoodsReceiptResponse mapToResponse(GoodsReceipt r) {
        BigDecimal totalAmount = BigDecimal.ZERO;
        int totalQty = 0;

        List<ReceiptDetailResponse> detailResponses = new ArrayList<>();
        if (r.getDetails() != null) {
            for (GoodsReceiptDetail d : r.getDetails()) {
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

        return GoodsReceiptResponse.builder()
                .id(r.getId())
                .receiptCode(r.getReceiptCode())
                .supplierId(r.getSupplier() != null ? r.getSupplier().getId() : null)
                .supplierName(r.getSupplier() != null ? r.getSupplier().getSupplierName() : null)
                .createdById(r.getCreatedBy() != null ? r.getCreatedBy().getId() : null)
                .createdByName(r.getCreatedBy() != null ? r.getCreatedBy().getFullName() : null)
                .confirmedById(r.getConfirmedBy() != null ? r.getConfirmedBy().getId() : null)
                .confirmedByName(r.getConfirmedBy() != null ? r.getConfirmedBy().getFullName() : null)
                .status(r.getStatus())
                .receiptDate(r.getReceiptDate())
                .confirmedAt(r.getConfirmedAt())
                .note(r.getNote())
                .totalAmount(totalAmount)
                .totalQuantity(totalQty)
                .details(detailResponses)
                .build();
    }
}
