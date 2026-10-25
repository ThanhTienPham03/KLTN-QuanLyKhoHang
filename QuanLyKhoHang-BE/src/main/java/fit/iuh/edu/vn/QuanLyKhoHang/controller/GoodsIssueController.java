package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.GoodsIssueRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.GoodsIssueResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.service.GoodsIssueService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/goods-issues")
public class GoodsIssueController {

    private final GoodsIssueService goodsIssueService;

    public GoodsIssueController(GoodsIssueService goodsIssueService) {
        this.goodsIssueService = goodsIssueService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<GoodsIssueResponse>>> getAllIssues(
            @RequestParam(required = false) ReceiptStatus status) {
        List<GoodsIssueResponse> issues = goodsIssueService.getAllIssues(status);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách phiếu xuất kho thành công", issues));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<GoodsIssueResponse>> getIssueById(@PathVariable Long id) {
        GoodsIssueResponse issue = goodsIssueService.getIssueById(id);
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết phiếu xuất kho thành công", issue));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<GoodsIssueResponse>> createIssue(
            @Valid @RequestBody GoodsIssueRequest request,
            @AuthenticationPrincipal Employee currentUser) {
        GoodsIssueResponse response = goodsIssueService.createIssue(request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo phiếu xuất kho thành công", response));
    }

    @PutMapping("/{id}/confirm")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<GoodsIssueResponse>> confirmIssue(
            @PathVariable Long id,
            @AuthenticationPrincipal Employee currentUser) {
        GoodsIssueResponse response = goodsIssueService.confirmIssue(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Xác nhận phiếu xuất kho thành công", response));
    }

    @PutMapping("/{id}/cancel")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<GoodsIssueResponse>> cancelIssue(@PathVariable Long id) {
        GoodsIssueResponse response = goodsIssueService.cancelIssue(id);
        return ResponseEntity.ok(ApiResponse.success("Hủy phiếu xuất kho thành công", response));
    }
}
