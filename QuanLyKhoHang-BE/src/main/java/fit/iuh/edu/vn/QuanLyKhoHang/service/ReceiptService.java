package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.*;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.GoodsIssue;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.GoodsReceipt;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.GoodsIssueRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.GoodsReceiptRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.ProductSerialRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ReceiptService {

    private final GoodsReceiptService goodsReceiptService;
    private final GoodsIssueService goodsIssueService;
    private final ProductSerialService productSerialService;
    private final ProductSerialRepository productSerialRepository;
    private final GoodsReceiptRepository goodsReceiptRepository;
    private final GoodsIssueRepository goodsIssueRepository;

    public ReceiptService(GoodsReceiptService goodsReceiptService,
                          GoodsIssueService goodsIssueService,
                          ProductSerialService productSerialService,
                          ProductSerialRepository productSerialRepository,
                          GoodsReceiptRepository goodsReceiptRepository,
                          GoodsIssueRepository goodsIssueRepository) {
        this.goodsReceiptService = goodsReceiptService;
        this.goodsIssueService = goodsIssueService;
        this.productSerialService = productSerialService;
        this.productSerialRepository = productSerialRepository;
        this.goodsReceiptRepository = goodsReceiptRepository;
        this.goodsIssueRepository = goodsIssueRepository;
    }

    public List<ReceiptResponse> getAllReceipts(ReceiptType type, ReceiptStatus status) {
        List<ReceiptResponse> result = new ArrayList<>();

        if (type == null || type == ReceiptType.NHAP_KHO) {
            List<GoodsReceiptResponse> receipts = goodsReceiptService.getAllReceipts(status);
            for (GoodsReceiptResponse r : receipts) {
                result.add(mapReceiptResponse(r));
            }
        }

        if (type == null || type == ReceiptType.XUAT_KHO) {
            List<GoodsIssueResponse> issues = goodsIssueService.getAllIssues(status);
            for (GoodsIssueResponse i : issues) {
                result.add(mapIssueResponse(i));
            }
        }

        result.sort(Comparator.comparing(ReceiptResponse::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())));
        return result;
    }

    public ReceiptResponse getReceiptById(Long id) {
        return getReceiptByIdOrCode(String.valueOf(id), null);
    }

    public ReceiptResponse getReceiptByIdOrCode(String identifier, ReceiptType type) {
        if (isGoodsIssue(identifier, type)) {
            GoodsIssue issue = findGoodsIssue(identifier);
            GoodsIssueResponse i = goodsIssueService.getIssueById(issue.getId());
            return mapIssueResponse(i);
        } else {
            GoodsReceipt receipt = findGoodsReceipt(identifier);
            GoodsReceiptResponse r = goodsReceiptService.getReceiptById(receipt.getId());
            return mapReceiptResponse(r);
        }
    }

    public List<String> getAvailableImeisForProduct(Long productId) {
        return productSerialService.getAvailableSerials(productId);
    }

    public List<ImeiSerialResponse> getAllImeiSerials() {
        return productSerialRepository.findAllWithDetails().stream().map(i -> {
            String supplierName = "Kho trung tâm";
            if (i.getReceiptDetail() != null && i.getReceiptDetail().getGoodsReceipt() != null && i.getReceiptDetail().getGoodsReceipt().getSupplier() != null) {
                supplierName = i.getReceiptDetail().getGoodsReceipt().getSupplier().getSupplierName();
            }

            String displayStatus = "Trong kho";
            if (i.getStatus() == ImeiStatus.PENDING_IN || i.getStatus() == ImeiStatus.PENDING_OUT) {
                displayStatus = "Chờ duyệt";
            } else if (i.getStatus() == ImeiStatus.EXPORTED) {
                displayStatus = "Đã xuất";
            }

            return ImeiSerialResponse.builder()
                    .id(i.getId())
                    .imei(i.getSerialNumber())
                    .sku(i.getProduct() != null ? i.getProduct().getSku() : "")
                    .name(i.getProduct() != null ? i.getProduct().getName() : "")
                    .category(i.getProduct() != null && i.getProduct().getCategory() != null ? i.getProduct().getCategory().getName() : "Thiết bị")
                    .supplier(supplierName)
                    .status(displayStatus)
                    .rawStatus(i.getStatus() != null ? i.getStatus().name() : "")
                    .createdAt(i.getCreatedAt())
                    .build();
        }).collect(Collectors.toList());
    }

    @Transactional
    public ReceiptResponse createReceipt(ReceiptRequest req, Employee currentUser) {
        if (req.getType() == ReceiptType.NHAP_KHO) {
            GoodsReceiptRequest grReq = GoodsReceiptRequest.builder()
                    .supplierId(req.getSupplierId())
                    .supplierName(req.getSupplierName())
                    .note(req.getNote())
                    .details(req.getDetails())
                    .build();
            GoodsReceiptResponse r = goodsReceiptService.createReceipt(grReq, currentUser);
            return mapReceiptResponse(r);
        } else {
            String recipient = (req.getRecipient() != null && !req.getRecipient().isBlank())
                    ? req.getRecipient().trim()
                    : (req.getSupplierName() != null && !req.getSupplierName().isBlank())
                            ? req.getSupplierName().trim()
                            : (req.getNote() != null && !req.getNote().isBlank() ? req.getNote().trim() : "Khách hàng");
            GoodsIssueRequest giReq = GoodsIssueRequest.builder()
                    .recipient(recipient)
                    .note(req.getNote())
                    .details(req.getDetails())
                    .build();
            GoodsIssueResponse i = goodsIssueService.createIssue(giReq, currentUser);
            return mapIssueResponse(i);
        }
    }

    @Transactional
    public ReceiptResponse updateReceiptImeis(Long id, List<ReceiptDetailRequest> details) {
        return updateReceiptImeis(id, details, null);
    }

    @Transactional
    public ReceiptResponse updateReceiptImeis(Long id, List<ReceiptDetailRequest> details, Employee currentUser) {
        GoodsReceiptResponse r = goodsReceiptService.updateReceiptSerials(id, details, currentUser);
        return mapReceiptResponse(r);
    }

    @Transactional
    public ReceiptResponse completeImport(Long id, Employee currentUser) {
        if (currentUser == null) {
            throw new BadRequestException("Không xác định được người dùng đang thực hiện hoàn tất nhập kho!");
        }
        GoodsReceiptResponse r = goodsReceiptService.confirmReceipt(id, currentUser);
        return mapReceiptResponse(r);
    }

    @Transactional
    public ReceiptResponse approveReceipt(Long id, String note, Employee currentUser) {
        return approveReceiptByIdOrCode(String.valueOf(id), null, note, currentUser);
    }

    @Transactional
    public ReceiptResponse approveReceiptByIdOrCode(String identifier, ReceiptType type, String note, Employee currentUser) {
        if (isGoodsIssue(identifier, type)) {
            GoodsIssue issue = findGoodsIssue(identifier);
            GoodsIssueResponse i = goodsIssueService.confirmIssue(issue.getId(), currentUser);
            return mapIssueResponse(i);
        } else {
            GoodsReceipt receipt = findGoodsReceipt(identifier);
            if (receipt.getStatus() == ReceiptStatus.CHO_DUYET) {
                // Quản lý duyệt bước 1: Duyệt kế hoạch -> chuyển sang Chờ nạp IMEI
                GoodsReceiptResponse r = goodsReceiptService.approveStage1(receipt.getId(), currentUser);
                return mapReceiptResponse(r);
            } else if (receipt.getStatus() == ReceiptStatus.CHO_NHAP_IMEI) {
                // Quản lý chốt hoàn tất nhập kho
                GoodsReceiptResponse r = goodsReceiptService.confirmReceipt(receipt.getId(), currentUser);
                return mapReceiptResponse(r);
            } else {
                throw new BadRequestException("Phiếu nhập đã được xử lý (trạng thái: " + receipt.getStatus() + ")");
            }
        }
    }

    @Transactional
    public ReceiptResponse rejectReceipt(Long id, String note, Employee currentUser) {
        return rejectReceiptByIdOrCode(String.valueOf(id), null, note, currentUser);
    }

    @Transactional
    public ReceiptResponse rejectReceiptByIdOrCode(String identifier, ReceiptType type, String note, Employee currentUser) {
        if (isGoodsIssue(identifier, type)) {
            GoodsIssue issue = findGoodsIssue(identifier);
            GoodsIssueResponse i = goodsIssueService.cancelIssue(issue.getId());
            return mapIssueResponse(i);
        } else {
            GoodsReceipt receipt = findGoodsReceipt(identifier);
            GoodsReceiptResponse r = goodsReceiptService.cancelReceipt(receipt.getId());
            return mapReceiptResponse(r);
        }
    }

    @Transactional
    public void deleteReceipt(Long id, Employee currentUser) {
        deleteReceiptByIdOrCode(String.valueOf(id), null, currentUser);
    }

    @Transactional
    public void deleteReceiptByIdOrCode(String identifier, ReceiptType type, Employee currentUser) {
        if (isGoodsIssue(identifier, type)) {
            GoodsIssue issue = findGoodsIssue(identifier);
            goodsIssueService.cancelIssue(issue.getId());
        } else {
            GoodsReceipt receipt = findGoodsReceipt(identifier);
            goodsReceiptService.cancelReceipt(receipt.getId());
        }
    }

    // ─── Helper Methods ───────────────────────────────────────────────

    private boolean isGoodsIssue(String identifier, ReceiptType type) {
        if (identifier == null) return false;
        String trimmed = identifier.trim();

        if (type == ReceiptType.XUAT_KHO || trimmed.startsWith("PX-") || trimmed.startsWith("PXK-")) {
            return true;
        }
        if (type == ReceiptType.NHAP_KHO || trimmed.startsWith("PNK-") || trimmed.startsWith("PN-")) {
            return false;
        }

        // Kiểm tra tồn tại theo mã
        if (goodsIssueRepository.findByIssueCode(trimmed).isPresent()) {
            return true;
        }
        if (goodsReceiptRepository.findByReceiptCode(trimmed).isPresent()) {
            return false;
        }

        // Kiểm tra theo ID số
        try {
            Long numId = Long.parseLong(trimmed);
            Optional<GoodsIssue> optIssue = goodsIssueRepository.findById(numId);
            Optional<GoodsReceipt> optReceipt = goodsReceiptRepository.findById(numId);

            if (optIssue.isPresent() && optReceipt.isEmpty()) {
                return true;
            }
            if (optIssue.isEmpty() && optReceipt.isPresent()) {
                return false;
            }
            if (optIssue.isPresent() && optReceipt.isPresent()) {
                // Nếu cả 2 đều tồn tại, ưu tiên phiếu đang ở trạng thái chờ duyệt
                if (optIssue.get().getStatus() == ReceiptStatus.CHO_DUYET &&
                    optReceipt.get().getStatus() != ReceiptStatus.CHO_DUYET &&
                    optReceipt.get().getStatus() != ReceiptStatus.CHO_NHAP_IMEI) {
                    return true;
                }
            }
        } catch (NumberFormatException ignored) {}

        return false;
    }

    private GoodsIssue findGoodsIssue(String identifier) {
        String trimmed = identifier.trim();
        Optional<GoodsIssue> opt = goodsIssueRepository.findByIssueCode(trimmed);
        if (opt.isPresent()) return opt.get();
        try {
            Long numId = Long.parseLong(trimmed);
            opt = goodsIssueRepository.findById(numId);
            if (opt.isPresent()) return opt.get();
        } catch (NumberFormatException ignored) {}
        throw new ResourceNotFoundException("Không tìm thấy phiếu xuất kho với mã/ID: " + identifier);
    }

    private GoodsReceipt findGoodsReceipt(String identifier) {
        String trimmed = identifier.trim();
        Optional<GoodsReceipt> opt = goodsReceiptRepository.findByReceiptCode(trimmed);
        if (opt.isPresent()) return opt.get();
        try {
            Long numId = Long.parseLong(trimmed);
            opt = goodsReceiptRepository.findById(numId);
            if (opt.isPresent()) return opt.get();
        } catch (NumberFormatException ignored) {}
        throw new ResourceNotFoundException("Không tìm thấy phiếu nhập kho với mã/ID: " + identifier);
    }

    private ReceiptResponse mapReceiptResponse(GoodsReceiptResponse r) {
        return ReceiptResponse.builder()
                .id(r.getId())
                .code(r.getReceiptCode())
                .type(ReceiptType.NHAP_KHO)
                .status(r.getStatus())
                .supplierId(r.getSupplierId())
                .supplierName(r.getSupplierName())
                .createdById(r.getCreatedById())
                .createdByName(r.getCreatedByName())
                .approvedById(r.getConfirmedById())
                .approvedByName(r.getConfirmedByName())
                .approvedAt(r.getConfirmedAt())
                .note(r.getNote())
                .totalAmount(r.getTotalAmount())
                .totalQuantity(r.getTotalQuantity())
                .createdAt(r.getReceiptDate())
                .details(r.getDetails())
                .build();
    }

    private ReceiptResponse mapIssueResponse(GoodsIssueResponse i) {
        return ReceiptResponse.builder()
                .id(i.getId())
                .code(i.getIssueCode())
                .type(ReceiptType.XUAT_KHO)
                .status(i.getStatus())
                .supplierName(i.getRecipient())
                .recipient(i.getRecipient())
                .createdById(i.getCreatedById())
                .createdByName(i.getCreatedByName())
                .approvedById(i.getConfirmedById())
                .approvedByName(i.getConfirmedByName())
                .approvedAt(i.getConfirmedAt())
                .note(i.getNote() != null ? i.getNote() : ("Người nhận: " + i.getRecipient()))
                .totalAmount(i.getTotalAmount())
                .totalQuantity(i.getTotalQuantity())
                .createdAt(i.getIssueDate())
                .details(i.getDetails())
                .build();
    }
}
