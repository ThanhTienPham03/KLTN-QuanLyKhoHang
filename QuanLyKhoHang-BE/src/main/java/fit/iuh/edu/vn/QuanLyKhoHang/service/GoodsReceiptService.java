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

    public GoodsReceiptService(GoodsReceiptRepository goodsReceiptRepository,
                               ProductRepository productRepository,
                               SupplierRepository supplierRepository,
                               ProductSerialRepository productSerialRepository,
                               InventoryTransactionRepository inventoryTransactionRepository,
                               CategoryRepository categoryRepository,
                               EmployeeRepository employeeRepository) {
        this.goodsReceiptRepository = goodsReceiptRepository;
        this.productRepository = productRepository;
        this.supplierRepository = supplierRepository;
        this.productSerialRepository = productSerialRepository;
        this.inventoryTransactionRepository = inventoryTransactionRepository;
        this.categoryRepository = categoryRepository;
        this.employeeRepository = employeeRepository;
    }

    public List<GoodsReceiptResponse> getAllReceipts(ReceiptStatus status) {
        List<GoodsReceipt> list = (status != null)
                ? goodsReceiptRepository.findByStatusOrderByReceiptDateDesc(status)
                : goodsReceiptRepository.findAllByOrderByReceiptDateDesc();
        return list.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public GoodsReceiptResponse getReceiptById(Long id) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + id));
        return mapToResponse(receipt);
    }

    @Transactional
    public GoodsReceiptResponse createReceipt(GoodsReceiptRequest req, Employee currentUser) {
        // 1. Tự động tìm hoặc tạo nhà cung cấp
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
            supplier = supplierRepository.findAll().stream().findFirst().orElseGet(() -> {
                Supplier def = Supplier.builder()
                        .supplierCode("NCC-DEFAULT")
                        .supplierName(req.getSupplierName() != null && !req.getSupplierName().trim().isEmpty() ? req.getSupplierName().trim() : "Nhà cung cấp tổng hợp")
                        .phone("0900000000")
                        .address("Việt Nam")
                        .active(true)
                        .build();
                return supplierRepository.save(def);
            });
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
                .status(ReceiptStatus.CHO_DUYET)
                .receiptDate(LocalDateTime.now())
                .note(req.getNote())
                .details(new ArrayList<>())
                .build();

        Set<String> serialTracker = new HashSet<>();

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
            if (product == null) {
                // Tự động thêm sản phẩm mới vào DB nếu chưa có
                Category defaultCat = categoryRepository.findAll().stream().findFirst().orElseGet(() -> {
                    Category cat = Category.builder().categoryCode("CAT-GEN").categoryName("Thiết bị chung").active(true).build();
                    return categoryRepository.save(cat);
                });
                String sku = itemReq.getSku() != null && !itemReq.getSku().trim().isEmpty() 
                        ? itemReq.getSku().trim() 
                        : ("SP-" + System.currentTimeMillis());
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

            // Nếu có nạp mã IMEI kèm theo
            if (itemReq.getImeiSerials() != null && !itemReq.getImeiSerials().isEmpty()) {
                for (String sn : itemReq.getImeiSerials()) {
                    String cleanSn = sn.trim().toUpperCase();
                    if (!serialTracker.add(cleanSn)) continue;
                    if (productSerialRepository.existsBySerialNumber(cleanSn)) continue;

                    ProductSerial ps = ProductSerial.builder()
                            .product(product)
                            .serialNumber(cleanSn)
                            .barcode(cleanSn)
                            .status(ImeiStatus.PENDING_IN)
                            .receiptDetail(detail)
                            .build();

                    detail.getSerials().add(ps);
                }
            }

            receipt.getDetails().add(detail);
        }

        GoodsReceipt saved = goodsReceiptRepository.save(receipt);
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsReceiptResponse approveStage1(Long id, Employee approver) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + id));

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể phê duyệt kế hoạch cho phiếu đang ở trạng thái chờ duyệt!");
        }

        receipt.setStatus(ReceiptStatus.CHO_NHAP_IMEI);
        receipt.setConfirmedBy(approver);
        receipt.setConfirmedAt(LocalDateTime.now());

        GoodsReceipt saved = goodsReceiptRepository.save(receipt);
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsReceiptResponse updateReceiptSerials(Long receiptId, List<ReceiptDetailRequest> details) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetails(receiptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + receiptId));

        if (receipt.getStatus() == ReceiptStatus.DA_DUYET || receipt.getStatus() == ReceiptStatus.TU_CHOI) {
            throw new BadRequestException("Không thể cập nhật mã Serial cho phiếu đã hoàn tất hoặc đã bị hủy!");
        }

        Set<String> serialTracker = new HashSet<>();

        for (ReceiptDetailRequest itemReq : details) {
            GoodsReceiptDetail targetDetail = receipt.getDetails().stream()
                    .filter(d -> (itemReq.getProductId() != null && d.getProduct().getId().equals(itemReq.getProductId())) ||
                                 (itemReq.getSku() != null && d.getProduct().getProductCode().equalsIgnoreCase(itemReq.getSku())))
                    .findFirst()
                    .orElse(null);

            if (targetDetail != null && itemReq.getImeiSerials() != null) {
                Set<String> existingInDetail = targetDetail.getSerials().stream()
                        .map(ProductSerial::getSerialNumber)
                        .collect(Collectors.toSet());

                for (String sn : itemReq.getImeiSerials()) {
                    String cleanSn = sn.trim().toUpperCase();
                    if (!serialTracker.add(cleanSn)) {
                        throw new BadRequestException("Mã Serial/IMEI '" + cleanSn + "' bị trùng lặp trong danh sách nạp!");
                    }

                    // Nếu mã đã có trong chính chi tiết này từ trước thì giữ nguyên
                    if (existingInDetail.contains(cleanSn)) {
                        continue;
                    }

                    // Kiểm tra xem mã đã tồn tại ở bất kỳ đâu trong kho chưa
                    Optional<ProductSerial> existingInDb = productSerialRepository.findBySerialNumber(cleanSn);
                    if (existingInDb.isPresent()) {
                        throw new BadRequestException("Mã Serial/IMEI '" + cleanSn + "' đã tồn tại trong hệ thống kho hoặc thuộc thiết bị khác!");
                    }

                    ProductSerial ps = ProductSerial.builder()
                            .product(targetDetail.getProduct())
                            .serialNumber(cleanSn)
                            .barcode(cleanSn)
                            .status(ImeiStatus.PENDING_IN)
                            .receiptDetail(targetDetail)
                            .build();
                    targetDetail.getSerials().add(ps);
                    productSerialRepository.save(ps);
                }
            }
        }
        GoodsReceipt saved = goodsReceiptRepository.save(receipt);
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsReceiptResponse confirmReceipt(Long id, Employee approver) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + id));

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET && receipt.getStatus() != ReceiptStatus.CHO_NHAP_IMEI) {
            throw new BadRequestException("Chỉ có thể xác nhận phiếu đang ở trạng thái chờ duyệt hoặc chờ nạp IMEI!");
        }

        // Kiểm tra tính đầy đủ của Serial/IMEI đối với các sản phẩm quản lý Serial
        for (GoodsReceiptDetail detail : receipt.getDetails()) {
            Product product = detail.getProduct();
            int requiredQty = detail.getQuantity() != null ? detail.getQuantity() : 0;
            int serialCount = detail.getSerials() != null ? detail.getSerials().size() : 0;
            if (product.getTrackingType() == TrackingType.SERIAL && serialCount < requiredQty) {
                throw new BadRequestException("Sản phẩm '" + product.getProductName() + "' (SKU: " + product.getProductCode()
                        + ") yêu cầu " + requiredQty + " mã Serial/IMEI nhưng hiện tại mới chỉ nạp " + serialCount + " mã. Vui lòng nạp đủ 100% trước khi hoàn tất nhập kho!");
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
            // Tăng số lượng tồn kho nguyên tử chống Race Condition
            productRepository.increaseStock(product.getId(), detail.getQuantity());
            product.setStock(product.getStock() + detail.getQuantity());
            product.setUpdatedAt(java.time.LocalDateTime.now());
            productRepository.save(product);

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
            if (product.getTrackingType() == TrackingType.QUANTITY) {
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
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsReceiptResponse cancelReceipt(Long id) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + id));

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
        return mapToResponse(saved);
    }

    private String generateCode() {
        LocalDate today = LocalDate.now();
        String prefix = "PN-" + today.format(DateTimeFormatter.ofPattern("yyMMdd")) + "-";
        long count = goodsReceiptRepository.countByDate(today.atStartOfDay(), today.plusDays(1).atStartOfDay()) + 1;
        return prefix + String.format("%04d", count);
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
