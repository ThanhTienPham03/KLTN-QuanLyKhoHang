package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthlyClosing;
import fit.iuh.edu.vn.QuanLyKhoHang.service.MonthLockService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "8. Chốt sổ Kỳ kế toán (Month Lock)", description = "Các API kiểm tra trạng thái khóa sổ và thực hiện khóa kỳ kho")
@RestController
@RequestMapping("/month-locks")
@PreAuthorize("hasRole('QUAN_LY_KHO')")
public class MonthLockController {

    private final MonthLockService monthLockService;

    public MonthLockController(MonthLockService monthLockService) {
        this.monthLockService = monthLockService;
    }

    @Operation(summary = "Lấy danh sách tất cả các kỳ đã khóa sổ")
    @GetMapping
    public ResponseEntity<ApiResponse<List<MonthlyClosing>>> getAllLocks() {
        return ResponseEntity.ok(ApiResponse.ok(monthLockService.getAllLocks()));
    }

    @Operation(summary = "Khóa sổ kho theo năm và tháng")
    @PostMapping("/lock")
    public ResponseEntity<ApiResponse<MonthlyClosing>> lockMonth(
            @RequestParam int year,
            @RequestParam int month,
            @AuthenticationPrincipal Employee currentUser) {
        MonthlyClosing lock = monthLockService.lockMonth(year, month, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Chốt sổ kho kỳ tháng " + month + "/" + year + " thành công", lock));
    }
}
