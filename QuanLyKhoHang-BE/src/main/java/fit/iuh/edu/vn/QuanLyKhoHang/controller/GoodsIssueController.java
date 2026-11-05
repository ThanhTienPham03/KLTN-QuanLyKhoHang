package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.GoodsIssueRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.GoodsIssueResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.service.GoodsIssueService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "6. Quản lý Phiếu Xuất Kho (Goods Issues)", description = "Lập lệnh xuất kho phân phối, chọn Serial/IMEI máy xuất, phê duyệt và hủy chứng từ xuất")
@RestController
@RequestMapping("/goods-issues")
public class GoodsIssueController {

    private final GoodsIssueService goodsIssueService;

    public GoodsIssueController(GoodsIssueService goodsIssueService) {
        this.goodsIssueService = goodsIssueService;
    }

    @Operation(summary = "Lấy danh sách phiếu xuất kho (lọc theo trạng thái)")
    @GetMapping
    public ResponseEntity<ApiResponse<List<GoodsIssueResponse>>> getAllIssues(
            @RequestParam(required = false) ReceiptStatus status) {
        List<GoodsIssueResponse> issues = goodsIssueService.getAllIssues(status);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách phiếu xuất kho thành công", issues));
    }

    @Operation(summary = "Lấy chi tiết phiếu xuất kho theo ID (kèm danh sách Serial/IMEI thiết bị xuất)")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<GoodsIssueResponse>> getIssueById(@PathVariable Long id) {
        GoodsIssueResponse issue = goodsIssueService.getIssueById(id);
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết phiếu xuất kho thành công", issue));
    }

    @Operation(summary = "Lập phiếu xuất kho mới (chọn mã Serial/IMEI)", description = "Phiếu tạo xong ở trạng thái CHO_DUYET")
    @PostMapping
    public ResponseEntity<ApiResponse<GoodsIssueResponse>> createIssue(
            @Valid @RequestBody GoodsIssueRequest request,
            @AuthenticationPrincipal Employee currentUser) {
        GoodsIssueResponse response = goodsIssueService.createIssue(request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo phiếu xuất kho thành công", response));
    }

    @Operation(summary = "Quản lý phê duyệt phiếu xuất kho", description = "Chuyển trạng thái sang DA_DUYET, giảm trừ tồn kho, cập nhật IMEI sang SOLD và ghi nhận Thẻ kho")
    @PutMapping("/{id}/confirm")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<GoodsIssueResponse>> confirmIssue(
            @PathVariable Long id,
            @AuthenticationPrincipal Employee currentUser) {
        GoodsIssueResponse response = goodsIssueService.confirmIssue(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Xác nhận phiếu xuất kho thành công", response));
    }

    @Operation(summary = "Quản lý từ chối / hủy phiếu xuất kho")
    @PutMapping("/{id}/cancel")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<GoodsIssueResponse>> cancelIssue(@PathVariable Long id) {
        GoodsIssueResponse response = goodsIssueService.cancelIssue(id);
        return ResponseEntity.ok(ApiResponse.success("Hủy phiếu xuất kho thành công", response));
    }
}
