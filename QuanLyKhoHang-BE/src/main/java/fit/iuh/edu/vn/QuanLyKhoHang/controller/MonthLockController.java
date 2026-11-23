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
public class MonthLockController {

    private final MonthLockService monthLockService;

    public MonthLockController(MonthLockService monthLockService) {
        this.monthLockService = monthLockService;
    }

    @Operation(summary = "Lấy danh sách tất cả các kỳ đã khóa sổ (Cả quản lý và nhân viên kho)")
    @GetMapping
    public ResponseEntity<ApiResponse<List<MonthlyClosing>>> getAllLocks() {
        return ResponseEntity.ok(ApiResponse.ok(monthLockService.getAllLocks()));
    }

    @Operation(summary = "Kiểm tra trạng thái khóa sổ theo năm và tháng")
    @GetMapping("/check")
    public ResponseEntity<ApiResponse<Boolean>> isMonthLocked(
            @RequestParam int year,
            @RequestParam int month) {
        return ResponseEntity.ok(ApiResponse.ok(monthLockService.isMonthLocked(year, month)));
    }

    @Operation(summary = "Khóa sổ kho theo năm và tháng (Chỉ Quản lý kho)")
    @PostMapping("/lock")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<MonthlyClosing>> lockMonth(
            @RequestParam int year,
            @RequestParam int month,
            @AuthenticationPrincipal Employee currentUser) {
        if (currentUser == null) {
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof Employee) {
                currentUser = (Employee) auth.getPrincipal();
            }
        }
        MonthlyClosing lock = monthLockService.lockMonth(year, month, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Chốt sổ kho kỳ tháng " + month + "/" + year + " thành công", lock));
    }

    @Operation(summary = "Mở khóa sổ kho theo năm và tháng (Chỉ Quản lý kho)")
    @PostMapping("/unlock")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<Void>> unlockMonth(
            @RequestParam int year,
            @RequestParam int month,
            @AuthenticationPrincipal Employee currentUser) {
        if (currentUser == null) {
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof Employee) {
                currentUser = (Employee) auth.getPrincipal();
            }
        }
        monthLockService.unlockMonth(year, month, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Mở khóa sổ kho kỳ tháng " + month + "/" + year + " thành công", null));
    }
}
