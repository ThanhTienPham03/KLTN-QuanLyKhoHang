package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ApprovalRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ReceiptDetailRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ReceiptRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ReceiptResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ReceiptService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "5 & 6. Quản lý Phiếu Kho Chung (Receipts)", description = "Các API thao tác tổng hợp phiếu nhập / xuất kho đa năng")
@RestController
@RequestMapping("/receipts")
public class ReceiptController {

    private final ReceiptService receiptService;

    public ReceiptController(ReceiptService receiptService) {
        this.receiptService = receiptService;
    }

    @Operation(summary = "Lấy danh sách phiếu kho (lọc theo loại phiếu NHAP/XUAT và trạng thái)")
    @GetMapping
    public ResponseEntity<ApiResponse<List<ReceiptResponse>>> getAllReceipts(
            @RequestParam(required = false) ReceiptType type,
            @RequestParam(required = false) ReceiptStatus status) {
        return ResponseEntity.ok(ApiResponse.ok(receiptService.getAllReceipts(type, status)));
    }

    @Operation(summary = "Lấy chi tiết phiếu kho theo ID hoặc mã phiếu")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ReceiptResponse>> getReceiptById(
            @PathVariable String id,
            @RequestParam(required = false) ReceiptType type) {
        return ResponseEntity.ok(ApiResponse.ok(receiptService.getReceiptByIdOrCode(id, type)));
    }

    @Operation(summary = "Lấy danh sách mã IMEI sẵn sàng xuất cho một sản phẩm")
    @GetMapping("/products/{productId}/available-imeis")
    public ResponseEntity<ApiResponse<List<String>>> getAvailableImeis(@PathVariable Long productId) {
        return ResponseEntity.ok(ApiResponse.ok(receiptService.getAvailableImeisForProduct(productId)));
    }

    @Operation(summary = "Lấy toàn bộ danh sách các bản ghi IMEI trong kho")
    @GetMapping("/imeis")
    public ResponseEntity<ApiResponse<List<fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ImeiSerialResponse>>> getAllImeis() {
        return ResponseEntity.ok(ApiResponse.ok(receiptService.getAllImeiSerials()));
    }

    @Operation(summary = "Lập phiếu kho mới (Nhập hoặc Xuất)")
    @PostMapping
    public ResponseEntity<ApiResponse<ReceiptResponse>> createReceipt(
            @Valid @RequestBody ReceiptRequest req,
            @AuthenticationPrincipal Employee currentUser) {
        ReceiptResponse response = receiptService.createReceipt(req, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo phiếu kho thành công", response));
    }

    @Operation(summary = "Cập nhật mã Serial/IMEI cho phiếu kho")
    @PutMapping("/{id}/imeis")
    @PreAuthorize("hasAnyRole('QUAN_LY_KHO', 'NHAN_VIEN_KHO')")
    public ResponseEntity<ApiResponse<ReceiptResponse>> updateReceiptImeis(
            @PathVariable Long id,
            @RequestBody List<ReceiptDetailRequest> details,
            @AuthenticationPrincipal Employee currentUser) {
        ReceiptResponse response = receiptService.updateReceiptImeis(id, details, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật mã Serial/IMEI cho phiếu kho thành công", response));
    }

    @Operation(summary = "Hoàn tất nhập kho và cập nhật tồn kho")
    @PutMapping("/{id}/complete-import")
    @PreAuthorize("hasAnyRole('QUAN_LY_KHO', 'NHAN_VIEN_KHO')")
    public ResponseEntity<ApiResponse<ReceiptResponse>> completeImport(
            @PathVariable Long id,
            @AuthenticationPrincipal Employee currentUser) {
        ReceiptResponse response = receiptService.completeImport(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Hoàn tất nhập kho và cập nhật tồn kho thành công", response));
    }

    @Operation(summary = "Phê duyệt phiếu kho (Quản lý kho)")
    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<ReceiptResponse>> approveReceipt(
            @PathVariable String id,
            @RequestParam(required = false) ReceiptType type,
            @RequestBody(required = false) ApprovalRequest req,
            @AuthenticationPrincipal Employee currentUser) {
        String note = (req != null) ? req.getNote() : null;
        ReceiptResponse response = receiptService.approveReceiptByIdOrCode(id, type, note, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Phê duyệt phiếu kho thành công", response));
    }

    @Operation(summary = "Từ chối phiếu kho (Quản lý kho)")
    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<ReceiptResponse>> rejectReceipt(
            @PathVariable String id,
            @RequestParam(required = false) ReceiptType type,
            @RequestBody(required = false) ApprovalRequest req,
            @AuthenticationPrincipal Employee currentUser) {
        String note = (req != null) ? req.getNote() : null;
        ReceiptResponse response = receiptService.rejectReceiptByIdOrCode(id, type, note, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Từ chối phiếu kho thành công", response));
    }

    @Operation(summary = "Xóa / Hủy phiếu kho (Quản lý kho)")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<Void>> deleteReceipt(
            @PathVariable String id,
            @RequestParam(required = false) ReceiptType type,
            @AuthenticationPrincipal Employee currentUser) {
        receiptService.deleteReceiptByIdOrCode(id, type, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Xóa phiếu thành công", null));
    }
}
