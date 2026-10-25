package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.*;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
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
@Transactional(readOnly = true)
public class ReceiptService {

    private final ReceiptRepository receiptRepository;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final ImeiSerialRepository imeiSerialRepository;
    private final MonthLockService monthLockService;
    private final AuditLogService auditLogService;

    public ReceiptService(ReceiptRepository receiptRepository,
                          ProductRepository productRepository,
                          SupplierRepository supplierRepository,
                          ImeiSerialRepository imeiSerialRepository,
                          MonthLockService monthLockService,
                          AuditLogService auditLogService) {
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
            receipts = receiptRepository.findByTypeAndStatusWithDetails(type, status);
        } else if (type != null) {
            receipts = receiptRepository.findByTypeWithDetails(type);
        } else if (status != null) {
            receipts = receiptRepository.findByStatusWithDetails(status);
        } else {
            receipts = receiptRepository.findAllWithDetails();
        }
        return receipts.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public ReceiptResponse getReceiptById(Long id) {
        Receipt receipt = receiptRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu với ID: " + id));
        return mapToResponse(receipt);
    }

    public List<String> getAvailableImeisForProduct(Long productId) {
        return imeiSerialRepository.findInStockCodesByProductId(productId);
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
        List<ImeiSerial> exportImeisToUpdate = new ArrayList<>();

        for (ReceiptDetailRequest itemReq : req.getDetails()) {
            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm ID: " + itemReq.getProductId()));

            int qty = itemReq.getQuantity();
            if (req.getType() == ReceiptType.XUAT_KHO && product.getStock() < qty) {
                throw new BadRequestException("Sản phẩm '" + product.getName() + "' chỉ còn tồn kho " + product.getStock() + ", không đủ xuất " + qty);
            }

            List<String> imeiList = itemReq.getImeiSerials() != null ? itemReq.getImeiSerials() : Collections.emptyList();

            if (product.isRequireImei()) {
                if (imeiList.size() != qty) {
                    throw new BadRequestException(String.format("Sản phẩm '%s' yêu cầu đúng %d mã IMEI/Serial, nhưng đã nhập %d mã",
                            product.getName(), qty, imeiList.size()));
                }

                for (String imeiCode : imeiList) {
                    String cleanCode = imeiCode.trim().toUpperCase();
                    if (cleanCode.isEmpty()) {
                        throw new BadRequestException("Mã IMEI không được để trống");
                    }
                    if (!requestImeis.add(cleanCode)) {
                        throw new BadRequestException("Mã IMEI '" + cleanCode + "' bị trùng lặp trong phiếu này");
                    }

                    if (req.getType() == ReceiptType.NHAP_KHO) {
                        Optional<ImeiSerial> existing = imeiSerialRepository.findByCode(cleanCode);
                        if (existing.isPresent()) {
                            ImeiStatus s = existing.get().getStatus();
                            if (s == ImeiStatus.IN_STOCK || s == ImeiStatus.PENDING_IN || s == ImeiStatus.PENDING_OUT) {
                                throw new BadRequestException("Mã IMEI '" + cleanCode + "' đã tồn tại trong kho hoặc đang chờ nhập!");
                            }
                        }
                    } else if (req.getType() == ReceiptType.XUAT_KHO) {
                        ImeiSerial inStock = imeiSerialRepository.findByCode(cleanCode)
                                .orElseThrow(() -> new BadRequestException("Mã IMEI '" + cleanCode + "' không tồn tại trong kho!"));

                        if (!inStock.getProduct().getId().equals(product.getId())) {
                            throw new BadRequestException("Mã IMEI '" + cleanCode + "' thuộc về sản phẩm '" + inStock.getProduct().getName() + "', không phải '" + product.getName() + "'!");
                        }

                        if (inStock.getStatus() == ImeiStatus.PENDING_OUT) {
                            throw new BadRequestException("Mã IMEI '" + cleanCode + "' đã được chọn trong một phiếu xuất khác đang chờ phê duyệt!");
                        }

                        if (inStock.getStatus() != ImeiStatus.IN_STOCK) {
                            throw new BadRequestException("Mã IMEI '" + cleanCode + "' hiện không có sẵn trong kho để xuất (trạng thái: " + inStock.getStatus() + ")");
                        }
                    }
                }
            }

            BigDecimal unitPrice = itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : product.getImportPrice();
            ReceiptDetail detail = ReceiptDetail.builder()
                    .receipt(receipt)
                    .product(product)
                    .quantity(qty)
                    .unitPrice(unitPrice)
                    .importedImeis(new ArrayList<>())
                    .exportedImeis(new ArrayList<>())
                    .build();

            if (product.isRequireImei()) {
                if (req.getType() == ReceiptType.NHAP_KHO) {
                    for (String imeiCode : imeiList) {
                        String cleanCode = imeiCode.trim().toUpperCase();
                        ImeiSerial is = ImeiSerial.builder()
                                .code(cleanCode)
                                .product(product)
                                .status(ImeiStatus.PENDING_IN)
                                .importDetail(detail)
                                .build();
                        detail.getImportedImeis().add(is);
                    }
                } else if (req.getType() == ReceiptType.XUAT_KHO) {
                    for (String imeiCode : imeiList) {
                        String cleanCode = imeiCode.trim().toUpperCase();
                        ImeiSerial existing = imeiSerialRepository.findByCode(cleanCode).orElseThrow();
                        existing.setStatus(ImeiStatus.PENDING_OUT);
                        existing.setExportDetail(detail);
                        exportImeisToUpdate.add(existing);
                        detail.getExportedImeis().add(existing);
                    }
                }
            }

            receipt.getDetails().add(detail);
        }

        Receipt saved = receiptRepository.save(receipt);

        if (!exportImeisToUpdate.isEmpty()) {
            imeiSerialRepository.saveAll(exportImeisToUpdate);
        }

        auditLogService.log(currentUser, "TAO_PHIEU", "RECEIPT", saved.getId(),
                "Tạo phiếu " + saved.getType() + " mã: " + saved.getCode());

        return mapToResponse(saved);
    }

    @Transactional
    public ReceiptResponse approveReceipt(Long id, String note, User approver) {
        Receipt receipt = receiptRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu với ID: " + id));

        if (receipt.isMonthLocked()) {
            throw new BadRequestException("Phiếu đã thuộc kỳ kho đã chốt sổ, không thể phê duyệt!");
        }

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể phê duyệt phiếu đang ở trạng thái 'Chờ duyệt'");
        }

        for (ReceiptDetail detail : receipt.getDetails()) {
            Product product = detail.getProduct();

            if (receipt.getType() == ReceiptType.NHAP_KHO) {
                // Tăng tồn kho
                product.setStock(product.getStock() + detail.getQuantity());
                if (detail.getUnitPrice() != null && detail.getUnitPrice().compareTo(BigDecimal.ZERO) > 0) {
                    product.setImportPrice(detail.getUnitPrice());
                }
                productRepository.save(product);

                // Kích hoạt các IMEI từ PENDING_IN sang IN_STOCK
                List<ImeiSerial> imeis = imeiSerialRepository.findByImportDetailId(detail.getId());
                for (ImeiSerial imei : imeis) {
                    imei.setStatus(ImeiStatus.IN_STOCK);
                }
                imeiSerialRepository.saveAll(imeis);

            } else if (receipt.getType() == ReceiptType.XUAT_KHO) {
                // Giảm tồn kho
                if (product.getStock() < detail.getQuantity()) {
                    throw new BadRequestException("Tồn kho sản phẩm '" + product.getName() + "' không đủ xuất! (Còn: " + product.getStock() + ")");
                }
                product.setStock(product.getStock() - detail.getQuantity());
                productRepository.save(product);

                // Chuyển các IMEI từ PENDING_OUT sang EXPORTED
                List<ImeiSerial> imeis = imeiSerialRepository.findByExportDetailId(detail.getId());
                for (ImeiSerial imei : imeis) {
                    imei.setStatus(ImeiStatus.EXPORTED);
                }
                imeiSerialRepository.saveAll(imeis);
            }
        }

        receipt.setStatus(ReceiptStatus.DA_DUYET);
        receipt.setApprovedBy(approver);
        receipt.setApprovedAt(LocalDateTime.now());
        if (note != null && !note.trim().isEmpty()) {
            receipt.setNote((receipt.getNote() != null ? receipt.getNote() + " | " : "") + "Duyệt: " + note.trim());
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
            throw new BadRequestException("Phiếu đã thuộc kỳ kho đã chốt sổ, không thể từ chối!");
        }

        if (receipt.getStatus() != ReceiptStatus.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể từ chối phiếu đang ở trạng thái 'Chờ duyệt'");
        }

        // Xử lý hoàn trả IMEI đúng logic nghiệp vụ:
        for (ReceiptDetail detail : receipt.getDetails()) {
            if (receipt.getType() == ReceiptType.NHAP_KHO) {
                // Với phiếu nhập bị từ chối: xóa bỏ các IMEI PENDING_IN khỏi DB
                imeiSerialRepository.deletePendingByImportDetailId(detail.getId());
            } else if (receipt.getType() == ReceiptType.XUAT_KHO) {
                // Với phiếu xuất bị từ chối: giải phóng khóa giữ chỗ, trả lại trạng thái IN_STOCK!
                List<ImeiSerial> imeis = imeiSerialRepository.findByExportDetailId(detail.getId());
                for (ImeiSerial imei : imeis) {
                    imei.setStatus(ImeiStatus.IN_STOCK);
                    imei.setExportDetail(null);
                }
                imeiSerialRepository.saveAll(imeis);
            }
        }

        receipt.setStatus(ReceiptStatus.TU_CHOI);
        receipt.setApprovedBy(rejecter);
        receipt.setApprovedAt(LocalDateTime.now());
        if (note != null && !note.trim().isEmpty()) {
            receipt.setNote((receipt.getNote() != null ? receipt.getNote() + " | " : "") + "Lý do từ chối: " + note.trim());
        }

        Receipt saved = receiptRepository.save(receipt);
        auditLogService.log(rejecter, "TU_CHOI_PHIEU", "RECEIPT", saved.getId(),
                "Từ chối phiếu " + saved.getCode() + (note != null ? " - " + note.trim() : ""));

        return mapToResponse(saved);
    }

    @Transactional
    public void deleteReceipt(Long id, User currentUser) {
        Receipt receipt = receiptRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu với ID: " + id));

        if (receipt.isMonthLocked()) {
            throw new BadRequestException("Phiếu đã thuộc kỳ kho đã chốt sổ, không thể xóa!");
        }

        if (receipt.getStatus() == ReceiptStatus.DA_DUYET) {
            throw new BadRequestException("Không thể xóa phiếu đã được phê duyệt!");
        }

        // Giải phóng IMEI nếu đang ở phiếu xuất chưa duyệt
        for (ReceiptDetail detail : receipt.getDetails()) {
            if (receipt.getType() == ReceiptType.XUAT_KHO) {
                List<ImeiSerial> imeis = imeiSerialRepository.findByExportDetailId(detail.getId());
                for (ImeiSerial imei : imeis) {
                    if (imei.getStatus() == ImeiStatus.PENDING_OUT) {
                        imei.setStatus(ImeiStatus.IN_STOCK);
                    }
                    imei.setExportDetail(null);
                }
                imeiSerialRepository.saveAll(imeis);
            } else if (receipt.getType() == ReceiptType.NHAP_KHO) {
                imeiSerialRepository.deletePendingByImportDetailId(detail.getId());
            }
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

                List<String> imeis;
                if (r.getType() == ReceiptType.NHAP_KHO) {
                    imeis = imeiSerialRepository.findByImportDetailId(d.getId())
                            .stream().map(ImeiSerial::getCode).collect(Collectors.toList());
                } else {
                    imeis = imeiSerialRepository.findByExportDetailId(d.getId())
                            .stream().map(ImeiSerial::getCode).collect(Collectors.toList());
                }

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

    public List<ImeiSerialResponse> getAllImeiSerials() {
        return imeiSerialRepository.findAll().stream().map(i -> {
            String supplierName = "Kho trung tâm";
            if (i.getImportDetail() != null && i.getImportDetail().getReceipt() != null && i.getImportDetail().getReceipt().getSupplier() != null) {
                supplierName = i.getImportDetail().getReceipt().getSupplier().getName();
            }

            String displayStatus = "Trong kho";
            if (i.getStatus() == ImeiStatus.PENDING_IN || i.getStatus() == ImeiStatus.PENDING_OUT) {
                displayStatus = "Chờ duyệt";
            } else if (i.getStatus() == ImeiStatus.EXPORTED) {
                displayStatus = "Đã xuất";
            }

            return ImeiSerialResponse.builder()
                    .id(i.getId())
                    .imei(i.getCode())
                    .sku(i.getProduct() != null ? i.getProduct().getSku() : "")
                    .name(i.getProduct() != null ? i.getProduct().getName() : "")
                    .category(i.getProduct() != null && i.getProduct().getCategory() != null ? i.getProduct().getCategory().getName() : "Thiết bị")
                    .supplier(supplierName)
                    .status(displayStatus)
                    .rawStatus(i.getStatus().name())
                    .createdAt(i.getCreatedAt())
                    .build();
        }).collect(Collectors.toList());
    }
}

