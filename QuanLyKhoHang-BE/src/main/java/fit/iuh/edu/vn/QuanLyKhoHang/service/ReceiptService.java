package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.*;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReceiptService {

    private final GoodsReceiptService goodsReceiptService;
    private final GoodsIssueService goodsIssueService;
    private final ProductSerialService productSerialService;

    public ReceiptService(GoodsReceiptService goodsReceiptService,
                          GoodsIssueService goodsIssueService,
                          ProductSerialService productSerialService) {
        this.goodsReceiptService = goodsReceiptService;
        this.goodsIssueService = goodsIssueService;
        this.productSerialService = productSerialService;
    }

    public List<ReceiptResponse> getAllReceipts(ReceiptType type, ReceiptStatus status) {
        List<ReceiptResponse> result = new ArrayList<>();

        if (type == null || type == ReceiptType.NHAP_KHO) {
            List<GoodsReceiptResponse> receipts = goodsReceiptService.getAllReceipts(status);
            for (GoodsReceiptResponse r : receipts) {
                result.add(ReceiptResponse.builder()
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
                        .build());
            }
        }

        if (type == null || type == ReceiptType.XUAT_KHO) {
            List<GoodsIssueResponse> issues = goodsIssueService.getAllIssues(status);
            for (GoodsIssueResponse i : issues) {
                result.add(ReceiptResponse.builder()
                        .id(i.getId())
                        .code(i.getIssueCode())
                        .type(ReceiptType.XUAT_KHO)
                        .status(i.getStatus())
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
                        .build());
            }
        }

        result.sort(Comparator.comparing(ReceiptResponse::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())));
        return result;
    }

    public ReceiptResponse getReceiptById(Long id) {
        try {
            GoodsReceiptResponse r = goodsReceiptService.getReceiptById(id);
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
        } catch (ResourceNotFoundException e) {
            GoodsIssueResponse i = goodsIssueService.getIssueById(id);
            return ReceiptResponse.builder()
                    .id(i.getId())
                    .code(i.getIssueCode())
                    .type(ReceiptType.XUAT_KHO)
                    .status(i.getStatus())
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

    public List<String> getAvailableImeisForProduct(Long productId) {
        return productSerialService.getAvailableSerials(productId);
    }

    public ReceiptResponse createReceipt(ReceiptRequest req, Employee currentUser) {
        if (req.getType() == ReceiptType.NHAP_KHO) {
            GoodsReceiptRequest grReq = GoodsReceiptRequest.builder()
                    .supplierId(req.getSupplierId())
                    .supplierName(req.getSupplierName())
                    .note(req.getNote())
                    .details(req.getDetails())
                    .build();
            GoodsReceiptResponse r = goodsReceiptService.createReceipt(grReq, currentUser);
            return getReceiptById(r.getId());
        } else {
            GoodsIssueRequest giReq = GoodsIssueRequest.builder()
                    .recipient(req.getNote() != null && !req.getNote().isEmpty() ? req.getNote() : "Khách hàng")
                    .note(req.getNote())
                    .details(req.getDetails())
                    .build();
            GoodsIssueResponse i = goodsIssueService.createIssue(giReq, currentUser);
            return getReceiptById(i.getId());
        }
    }

    public ReceiptResponse updateReceiptImeis(Long id, List<ReceiptDetailRequest> details) {
        GoodsReceiptResponse r = goodsReceiptService.updateReceiptSerials(id, details);
        return getReceiptById(r.getId());
    }

    public ReceiptResponse approveReceipt(Long id, String note, Employee currentUser) {
        try {
            GoodsReceiptResponse r = goodsReceiptService.confirmReceipt(id, currentUser);
            return getReceiptById(r.getId());
        } catch (Exception e) {
            GoodsIssueResponse i = goodsIssueService.confirmIssue(id, currentUser);
            return getReceiptById(i.getId());
        }
    }

    public ReceiptResponse rejectReceipt(Long id, String note, Employee currentUser) {
        try {
            GoodsReceiptResponse r = goodsReceiptService.cancelReceipt(id);
            return getReceiptById(r.getId());
        } catch (Exception e) {
            GoodsIssueResponse i = goodsIssueService.cancelIssue(id);
            return getReceiptById(i.getId());
        }
    }

    public void deleteReceipt(Long id, Employee currentUser) {
        try {
            goodsReceiptService.cancelReceipt(id);
        } catch (Exception e) {
            goodsIssueService.cancelIssue(id);
        }
    }
}
