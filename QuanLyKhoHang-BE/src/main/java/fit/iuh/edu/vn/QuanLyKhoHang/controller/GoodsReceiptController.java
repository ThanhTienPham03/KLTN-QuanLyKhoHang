package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.GoodsReceiptRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.GoodsReceiptResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.service.GoodsReceiptService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/goods-receipts")
public class GoodsReceiptController {

    private final GoodsReceiptService goodsReceiptService;

    public GoodsReceiptController(GoodsReceiptService goodsReceiptService) {
        this.goodsReceiptService = goodsReceiptService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<GoodsReceiptResponse>>> getAllReceipts(
            @RequestParam(required = false) ReceiptStatus status) {
        List<GoodsReceiptResponse> receipts = goodsReceiptService.getAllReceipts(status);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách phiếu nhập kho thành công", receipts));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<GoodsReceiptResponse>> getReceiptById(@PathVariable Long id) {
        GoodsReceiptResponse receipt = goodsReceiptService.getReceiptById(id);
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết phiếu nhập kho thành công", receipt));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<GoodsReceiptResponse>> createReceipt(
            @Valid @RequestBody GoodsReceiptRequest request,
            @AuthenticationPrincipal Employee currentUser) {
        GoodsReceiptResponse response = goodsReceiptService.createReceipt(request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo phiếu nhập kho thành công", response));
    }

    @PutMapping("/{id}/confirm")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<GoodsReceiptResponse>> confirmReceipt(
            @PathVariable Long id,
            @AuthenticationPrincipal Employee currentUser) {
        GoodsReceiptResponse response = goodsReceiptService.confirmReceipt(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Xác nhận phiếu nhập kho thành công", response));
    }

    @PutMapping("/{id}/cancel")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<GoodsReceiptResponse>> cancelReceipt(@PathVariable Long id) {
        GoodsReceiptResponse response = goodsReceiptService.cancelReceipt(id);
        return ResponseEntity.ok(ApiResponse.success("Hủy phiếu nhập kho thành công", response));
    }
}
