package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthlyClosing;
import fit.iuh.edu.vn.QuanLyKhoHang.service.MonthlyClosingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "8. Chốt sổ Kỳ kế toán (Monthly Closing)", description = "Chốt số liệu tồn kho cuối kỳ, tính toán tồn đầu/cuối và ngăn chặn sửa chứng từ quá hạn")
@RestController
@RequestMapping("/monthly-closings")
public class MonthlyClosingController {

    private final MonthlyClosingService monthlyClosingService;

    public MonthlyClosingController(MonthlyClosingService monthlyClosingService) {
        this.monthlyClosingService = monthlyClosingService;
    }

    @Operation(summary = "Lấy danh sách các kỳ chốt sổ kho")
    @GetMapping
    public ResponseEntity<ApiResponse<List<MonthlyClosing>>> getAllClosings() {
        List<MonthlyClosing> list = monthlyClosingService.getAllClosings();
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách chốt sổ thành công", list));
    }

    @Operation(summary = "Lấy thông tin chốt sổ theo Năm và Tháng")
    @GetMapping("/{year}/{month}")
    public ResponseEntity<ApiResponse<MonthlyClosing>> getClosing(
            @PathVariable Integer year,
            @PathVariable Integer month) {
        return monthlyClosingService.getClosing(year, month)
                .map(c -> ResponseEntity.ok(ApiResponse.success("Lấy thông tin chốt sổ thành công", c)))
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Thực hiện khóa sổ và chốt số liệu kỳ kho (Quản lý kho)")
    @PostMapping("/{year}/{month}")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<MonthlyClosing>> closeMonth(
            @PathVariable Integer year,
            @PathVariable Integer month,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal Employee currentUser) {
        if (currentUser == null) {
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof Employee) {
                currentUser = (Employee) auth.getPrincipal();
            }
        }
        String note = (body != null) ? body.get("note") : null;
        MonthlyClosing closing = monthlyClosingService.closeMonth(year, month, note, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Chốt sổ kỳ kho thành công", closing));
    }

    @Operation(summary = "Mở khóa sổ kỳ kho (Quản lý kho)")
    @DeleteMapping("/{year}/{month}")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<Void>> reopenMonth(
            @PathVariable Integer year,
            @PathVariable Integer month,
            @AuthenticationPrincipal Employee currentUser) {
        if (currentUser == null) {
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof Employee) {
                currentUser = (Employee) auth.getPrincipal();
            }
        }
        monthlyClosingService.unlockMonth(year, month, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Mở khóa sổ kỳ kho thành công", null));
    }
}
