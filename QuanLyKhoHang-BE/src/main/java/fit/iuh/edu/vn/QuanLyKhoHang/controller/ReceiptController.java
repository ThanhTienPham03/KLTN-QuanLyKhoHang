package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ApprovalRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ReceiptRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ReceiptResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ReceiptService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/receipts")
public class ReceiptController {

    private final ReceiptService receiptService;

    public ReceiptController(ReceiptService receiptService) {
        this.receiptService = receiptService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ReceiptResponse>>> getAllReceipts(
            @RequestParam(required = false) ReceiptType type,
            @RequestParam(required = false) ReceiptStatus status) {
        return ResponseEntity.ok(ApiResponse.ok(receiptService.getAllReceipts(type, status)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ReceiptResponse>> getReceiptById(
            @PathVariable String id,
            @RequestParam(required = false) ReceiptType type) {
        return ResponseEntity.ok(ApiResponse.ok(receiptService.getReceiptByIdOrCode(id, type)));
    }

    @GetMapping("/products/{productId}/available-imeis")
    public ResponseEntity<ApiResponse<List<String>>> getAvailableImeis(@PathVariable Long productId) {
        return ResponseEntity.ok(ApiResponse.ok(receiptService.getAvailableImeisForProduct(productId)));
    }

    @GetMapping("/imeis")
    public ResponseEntity<ApiResponse<List<fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ImeiSerialResponse>>> getAllImeis() {
        return ResponseEntity.ok(ApiResponse.ok(receiptService.getAllImeiSerials()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ReceiptResponse>> createReceipt(
            @Valid @RequestBody ReceiptRequest req,
            @AuthenticationPrincipal Employee currentUser) {
        ReceiptResponse response = receiptService.createReceipt(req, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo phiếu kho thành công", response));
    }

    @PutMapping("/{id}/imeis")
    public ResponseEntity<ApiResponse<ReceiptResponse>> updateReceiptImeis(
            @PathVariable Long id,
            @RequestBody List<fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ReceiptDetailRequest> details) {
        ReceiptResponse response = receiptService.updateReceiptImeis(id, details);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật mã Serial/IMEI cho phiếu kho thành công", response));
    }

    @PutMapping("/{id}/complete-import")
    public ResponseEntity<ApiResponse<ReceiptResponse>> completeImport(
            @PathVariable Long id,
            @AuthenticationPrincipal Employee currentUser) {
        ReceiptResponse response = receiptService.completeImport(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Hoàn tất nhập kho và cập nhật tồn kho thành công", response));
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<ReceiptResponse>> approveReceipt(
            @PathVariable String id,
            @RequestParam(required = false) ReceiptType type,
            @RequestBody(required = false) ApprovalRequest req,
            @AuthenticationPrincipal Employee currentUser) {
        String note = (req != null) ? req.getNote() : null;
        ReceiptType finalType = (type != null) ? type : ((req != null) ? req.getType() : null);
        ReceiptResponse response = receiptService.approveReceiptByIdOrCode(id, finalType, note, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Phê duyệt phiếu kho thành công", response));
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<ReceiptResponse>> rejectReceipt(
            @PathVariable String id,
            @RequestParam(required = false) ReceiptType type,
            @RequestBody(required = false) ApprovalRequest req,
            @AuthenticationPrincipal Employee currentUser) {
        String note = (req != null) ? req.getNote() : null;
        ReceiptType finalType = (type != null) ? type : ((req != null) ? req.getType() : null);
        ReceiptResponse response = receiptService.rejectReceiptByIdOrCode(id, finalType, note, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Từ chối phiếu kho thành công", response));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteReceipt(
            @PathVariable String id,
            @RequestParam(required = false) ReceiptType type,
            @AuthenticationPrincipal Employee currentUser) {
        receiptService.deleteReceiptByIdOrCode(id, type, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Xóa phiếu thành công", null));
    }
}
