package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.*;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReceiptService {

    private final ReceiptRepository receiptRepository;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final ImeiSerialRepository imeiSerialRepository;
    private final MonthLockService monthLockService;
    private final AuditLogService auditLogService;

    public ReceiptService(ReceiptRepository receiptRepository, ProductRepository productRepository, SupplierRepository supplierRepository, ImeiSerialRepository imeiSerialRepository, MonthLockService monthLockService, AuditLogService auditLogService) {
        this.receiptRepository = receiptRepository;
        this.productRepository = productRepository;
        this.supplierRepository = supplierRepository;
        this.imeiSerialRepository = imeiSerialRepository;
        this.monthLockService = monthLockService;
        this.auditLogService = auditLogService;
    }

    public List<ReceiptResponse> getAllReceipts(ReceiptType type, ReceiptStatus status) {
        List<Receipt> receipts;
        if (type != null && status != null) {
            receipts = receiptRepository.findByTypeAndStatusOrderByCreatedAtDesc(type, status);
        } else if (type != null) {
            receipts = receiptRepository.findByTypeOrderByCreatedAtDesc(type);
        } else if (status != null) {
            receipts = receiptRepository.findByStatusOrderByCreatedAtDesc(status);
        } else {
            receipts = receiptRepository.findAllByOrderByCreatedAtDesc();
        }
        return receipts.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public ReceiptResponse getReceiptById(Long id) {
        Receipt receipt = receiptRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu với ID: " + id));
        return mapToResponse(receipt);
    }

    public List<String> getAvailableImeisForProduct(Long productId) {
        return imeiSerialRepository.findInStockByProductId(productId).stream()
                .map(ImeiSerial::getCode)
                .collect(Collectors.toList());
    }

    @Transactional
    public ReceiptResponse createReceipt(ReceiptRequest req, User currentUser) {
        LocalDate now = LocalDate.now();
        if (monthLockService.isMonthLocked(now.getYear(), now.getMonthValue())) {
            throw new BadRequestException("Tháng " + now.getMonthValue() + "/" + now.getYear() + " đã bị chốt sổ kho. Không thể tạo thêm phiếu!");
        }

        Supplier supplier = null;
        if (req.getType() == ReceiptType.NHAP_KHO) {
            if (req.getSupplierId() == null) {
                throw new BadRequestException("Phiếu nhập kho bắt buộc phải chọn nhà cung cấp");
            }
            supplier = supplierRepository.findById(req.getSupplierId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp với ID: " + req.getSupplierId()));
        }

        String code = generateReceiptCode(req.getType());

        Receipt receipt = Receipt.builder()
                .code(code)
                .type(req.getType())
                .status(ReceiptStatus.CHO_DUYET)
                .supplier(supplier)
                .createdBy(currentUser)
                .note(req.getNote())
                .monthLocked(false)
                .details(new ArrayList<>())
                .build();

        Set<String> requestImeis = new HashSet<>();

        for (ReceiptDetailRequest itemReq : req.getDetails()) {
            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm ID: " + itemReq.getProductId()));

            if (req.getType() == ReceiptType.XUAT_KHO) {
                if (product.getStock() < itemReq.getQuantity()) {
                    throw new BadRequestException("Sản phẩm '" + product.getName() + "' chỉ còn " + product.getStock() + " trong kho, không đủ xuất " + itemReq.getQuantity());
                }
            }

            List<String> imeiList = itemReq.getImeiSerials() != null ? itemReq.getImeiSerials() : new ArrayList<>();
            if (product.isRequireImei()) {
                if (imeiList.size() != itemReq.getQuantity()) {
                    throw new BadRequestException("Sản phẩm '" + product.getName() + "' yêu cầu đúng " + itemReq.getQuantity() + " mã IMEI/Serial, nhưng đã nhập " + imeiList.size());
                }

                for (String imei : imeiList) {
                    imei = imei.trim();
                    if (imei.isEmpty()) {
                        throw new BadRequestException("Mã IMEI không được để trống");
                    }
                    if (!requestImeis.add(imei.toUpperCase())) {
                        throw new BadRequestException("Mã IMEI '" + imei + "' bị lặp lại trong phiếu");
                    }

                    if (req.getType() == ReceiptType.NHAP_KHO) {
                        if (imeiSerialRepository.existsByCodeAndStatus(imei, "IN")) {
                            throw new BadRequestException("Mã IMEI '" + imei + "' đã tồn tại trong kho!");
                        }
                    } else if (req.getType() == ReceiptType.XUAT_KHO) {
                        Optional<ImeiSerial> inStock = imeiSerialRepository.findByCodeAndStatus(imei, "IN");
                        if (inStock.isEmpty()) {
                            throw new BadRequestException("Mã IMEI '" + imei + "' không tồn tại trong kho để xuất!");
                        }
                    }
                }
            }

            ReceiptDetail detail = ReceiptDetail.builder()
                    .receipt(receipt)
                    .product(product)
                    .quantity(itemReq.getQuantity())
                    .unitPrice(itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : product.getImportPrice())
                    .imeiSerials(new ArrayList<>())
                    .build();

            for (String imei : imeiList) {
                ImeiSerial is = ImeiSerial.builder()
                        .receiptDetail(detail)
                        .code(imei.trim().toUpperCase())
                        .status("PENDING")
                        .build();
                detail.getImeiSerials().add(is);
            }

            receipt.getDetails().add(detail);
        }

        Receipt saved = receiptRepository.save(receipt);
        auditLogService.log(currentUser, "TAO_PHIEU", "RECEIPT", saved.getId(),
                "Tạo phiếu " + saved.getType() + " mã: " + saved.getCode());

        return mapToResponse(saved);
    }

    @Transactional
    public ReceiptResponse approveReceipt(Long id, String note, User approver) {
        Receipt receipt = receiptRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu với ID: " + id));

        if (receipt.isMonthLocked()) {
            throw new BadRequestException("Phiếu đã thuộc tháng chốt sổ kho, không thể duyệt!");
        }

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể duyệt phiếu đang ở trạng thái 'Chờ duyệt'");
        }

        for (ReceiptDetail detail : receipt.getDetails()) {
            Product product = detail.getProduct();

            if (receipt.getType() == ReceiptType.NHAP_KHO) {
                product.setStock(product.getStock() + detail.getQuantity());
                if (detail.getUnitPrice() != null && detail.getUnitPrice().compareTo(BigDecimal.ZERO) > 0) {
                    product.setImportPrice(detail.getUnitPrice());
                }
                productRepository.save(product);

                for (ImeiSerial imei : detail.getImeiSerials()) {
                    imei.setStatus("IN");
                }
            } else if (receipt.getType() == ReceiptType.XUAT_KHO) {
                if (product.getStock() < detail.getQuantity()) {
                    throw new BadRequestException("Tồn kho sản phẩm '" + product.getName() + "' không đủ xuất! (Còn: " + product.getStock() + ")");
                }
                product.setStock(product.getStock() - detail.getQuantity());
                productRepository.save(product);

                // Đánh dấu IMEI đang IN trong kho thành OUT theo code được chọn trong phiếu xuất
                for (ImeiSerial imei : detail.getImeiSerials()) {
                    imeiSerialRepository.findByCodeAndStatus(imei.getCode(), "IN")
                            .ifPresent(orig -> {
                                orig.setStatus("OUT");
                                imeiSerialRepository.save(orig);
                            });
                    // Cập nhật bản ghi IMEI trong phiếu xuất
                    imei.setStatus("OUT");
                }
            }
        }

        receipt.setStatus(ReceiptStatus.DA_DUYET);
        receipt.setApprovedBy(approver);
        receipt.setApprovedAt(LocalDateTime.now());
        if (note != null && !note.trim().isEmpty()) {
            receipt.setNote((receipt.getNote() != null ? receipt.getNote() + " | " : "") + "Duyệt: " + note);
        }

        Receipt saved = receiptRepository.save(receipt);
        auditLogService.log(approver, "DUYET_PHIEU", "RECEIPT", saved.getId(),
                "Phê duyệt phiếu " + saved.getCode());

        return mapToResponse(saved);
    }

    @Transactional
    public ReceiptResponse rejectReceipt(Long id, String note, User rejecter) {
        Receipt receipt = receiptRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu với ID: " + id));

        if (receipt.isMonthLocked()) {
            throw new BadRequestException("Phiếu đã thuộc tháng chốt sổ kho, không thể từ chối!");
        }

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể từ chối phiếu đang ở trạng thái 'Chờ duyệt'");
        }

        receipt.setStatus(ReceiptStatus.TU_CHOI);
        receipt.setApprovedBy(rejecter);
        receipt.setApprovedAt(LocalDateTime.now());
        if (note != null && !note.trim().isEmpty()) {
            receipt.setNote((receipt.getNote() != null ? receipt.getNote() + " | " : "") + "Lý do từ chối: " + note);
        }

        for (ReceiptDetail detail : receipt.getDetails()) {
            for (ImeiSerial imei : detail.getImeiSerials()) {
                imei.setStatus("REJECTED");
            }
        }

        Receipt saved = receiptRepository.save(receipt);
        auditLogService.log(rejecter, "TU_CHOI_PHIEU", "RECEIPT", saved.getId(),
                "Từ chối phiếu " + saved.getCode() + (note != null ? " - Lý do: " + note : ""));

        return mapToResponse(saved);
    }

    @Transactional
    public void deleteReceipt(Long id, User currentUser) {
        Receipt receipt = receiptRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu với ID: " + id));

        if (receipt.isMonthLocked()) {
            throw new BadRequestException("Phiếu đã thuộc tháng chốt sổ kho, không thể xóa!");
        }

        if (receipt.getStatus() == ReceiptStatus.DA_DUYET) {
            throw new BadRequestException("Không thể xóa phiếu đã được duyệt! Hãy liên hệ Quản lý kho.");
        }

        auditLogService.log(currentUser, "XOA_PHIEU", "RECEIPT", receipt.getId(),
                "Xóa phiếu " + receipt.getCode());

        receiptRepository.delete(receipt);
    }

    private String generateReceiptCode(ReceiptType type) {
        LocalDate now = LocalDate.now();
        String prefix = (type == ReceiptType.NHAP_KHO) ? "PNK" : "PXK";
        long count = receiptRepository.countByTypeAndYearAndMonth(type, now.getYear(), now.getMonthValue()) + 1;
        return String.format("%s-%d%02d-%03d", prefix, now.getYear(), now.getMonthValue(), count);
    }

    private ReceiptResponse mapToResponse(Receipt r) {
        int totalQty = 0;
        BigDecimal totalAmt = BigDecimal.ZERO;

        List<ReceiptDetailResponse> details = new ArrayList<>();
        if (r.getDetails() != null) {
            for (ReceiptDetail d : r.getDetails()) {
                int qty = d.getQuantity() != null ? d.getQuantity() : 0;
                BigDecimal price = d.getUnitPrice() != null ? d.getUnitPrice() : BigDecimal.ZERO;
                BigDecimal itemTotal = price.multiply(BigDecimal.valueOf(qty));

                totalQty += qty;
                totalAmt = totalAmt.add(itemTotal);

                List<String> imeis = d.getImeiSerials() != null ?
                        d.getImeiSerials().stream().map(ImeiSerial::getCode).collect(Collectors.toList())
                        : new ArrayList<>();

                details.add(ReceiptDetailResponse.builder()
                        .id(d.getId())
                        .productId(d.getProduct() != null ? d.getProduct().getId() : null)
                        .productSku(d.getProduct() != null ? d.getProduct().getSku() : null)
                        .productName(d.getProduct() != null ? d.getProduct().getName() : null)
                        .quantity(qty)
                        .unitPrice(price)
                        .totalPrice(itemTotal)
                        .imeiSerials(imeis)
                        .build());
            }
        }

        return ReceiptResponse.builder()
                .id(r.getId())
                .code(r.getCode())
                .type(r.getType())
                .status(r.getStatus())
                .supplierId(r.getSupplier() != null ? r.getSupplier().getId() : null)
                .supplierName(r.getSupplier() != null ? r.getSupplier().getName() : null)
                .createdById(r.getCreatedBy() != null ? r.getCreatedBy().getId() : null)
                .createdByName(r.getCreatedBy() != null ? r.getCreatedBy().getFullName() : null)
                .approvedById(r.getApprovedBy() != null ? r.getApprovedBy().getId() : null)
                .approvedByName(r.getApprovedBy() != null ? r.getApprovedBy().getFullName() : null)
                .approvedAt(r.getApprovedAt())
                .note(r.getNote())
                .monthLocked(r.isMonthLocked())
                .totalQuantity(totalQty)
                .totalAmount(totalAmt)
                .details(details)
                .createdAt(r.getCreatedAt())
                .updatedAt(r.getUpdatedAt())
                .build();
    }
}
