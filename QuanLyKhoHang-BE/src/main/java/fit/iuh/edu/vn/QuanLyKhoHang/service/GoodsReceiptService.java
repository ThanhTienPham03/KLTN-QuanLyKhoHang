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

    public GoodsReceiptService(GoodsReceiptRepository goodsReceiptRepository,
                               ProductRepository productRepository,
                               SupplierRepository supplierRepository,
                               ProductSerialRepository productSerialRepository,
                               InventoryTransactionRepository inventoryTransactionRepository) {
        this.goodsReceiptRepository = goodsReceiptRepository;
        this.productRepository = productRepository;
        this.supplierRepository = supplierRepository;
        this.productSerialRepository = productSerialRepository;
        this.inventoryTransactionRepository = inventoryTransactionRepository;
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
        Supplier supplier = supplierRepository.findById(req.getSupplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp với ID: " + req.getSupplierId()));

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
            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm ID: " + itemReq.getProductId()));

            BigDecimal unitCost = itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : product.getUnitPrice();
            BigDecimal lineTotal = unitCost.multiply(BigDecimal.valueOf(itemReq.getQuantity()));

            GoodsReceiptDetail detail = GoodsReceiptDetail.builder()
                    .goodsReceipt(receipt)
                    .product(product)
                    .quantity(itemReq.getQuantity())
                    .unitCost(unitCost)
                    .lineTotal(lineTotal)
                    .serials(new ArrayList<>())
                    .build();

            if (product.getTrackingType() == TrackingType.SERIAL) {
                if (itemReq.getImeiSerials() == null || itemReq.getImeiSerials().size() != itemReq.getQuantity()) {
                    throw new BadRequestException("Sản phẩm '" + product.getProductName() + "' yêu cầu nhập đủ " +
                            itemReq.getQuantity() + " số Serial/IMEI!");
                }

                for (String sn : itemReq.getImeiSerials()) {
                    String cleanSn = sn.trim().toUpperCase();
                    if (!serialTracker.add(cleanSn)) {
                        throw new BadRequestException("Serial/IMEI '" + cleanSn + "' bị trùng lặp trong phiếu!");
                    }
                    if (productSerialRepository.existsBySerialNumber(cleanSn)) {
                        throw new BadRequestException("Serial/IMEI '" + cleanSn + "' đã tồn tại trong hệ thống!");
                    }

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
    public GoodsReceiptResponse confirmReceipt(Long id, Employee approver) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + id));

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể xác nhận phiếu đang ở trạng thái chờ duyệt!");
        }

        receipt.setStatus(ReceiptStatus.DA_DUYET);
        receipt.setConfirmedBy(approver);
        receipt.setConfirmedAt(LocalDateTime.now());

        for (GoodsReceiptDetail detail : receipt.getDetails()) {
            Product product = detail.getProduct();
            // Tăng số lượng tồn kho
            product.setStock(product.getStock() + detail.getQuantity());
            productRepository.save(product);

            // Cập nhật trạng thái Serials sang IN_STOCK
            for (ProductSerial ps : detail.getSerials()) {
                ps.setStatus(ImeiStatus.IN_STOCK);
                productSerialRepository.save(ps);

                // Ghi nhận Thẻ kho cho từng Serial
                InventoryTransaction itSerial = InventoryTransaction.builder()
                        .product(product)
                        .employee(approver)
                        .receiptDetail(detail)
                        .serial(ps)
                        .transactionType(TransactionType.RECEIPT)
                        .quantityChange(1)
                        .transactionDate(LocalDateTime.now())
                        .referenceCode(receipt.getReceiptCode())
                        .build();
                inventoryTransactionRepository.save(itSerial);
            }

            // Nếu sản phẩm quản lý theo số lượng thông thường (không quản lý Serial riêng lẻ)
            if (product.getTrackingType() == TrackingType.QUANTITY) {
                InventoryTransaction itQty = InventoryTransaction.builder()
                        .product(product)
                        .employee(approver)
                        .receiptDetail(detail)
                        .transactionType(TransactionType.RECEIPT)
                        .quantityChange(detail.getQuantity())
                        .transactionDate(LocalDateTime.now())
                        .referenceCode(receipt.getReceiptCode())
                        .build();
                inventoryTransactionRepository.save(itQty);
            }
        }

        GoodsReceipt saved = goodsReceiptRepository.save(receipt);
        return mapToResponse(saved);
    }

    @Transactional
    public GoodsReceiptResponse cancelReceipt(Long id) {
        GoodsReceipt receipt = goodsReceiptRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với ID: " + id));

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể hủy phiếu đang ở trạng thái chờ duyệt!");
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
