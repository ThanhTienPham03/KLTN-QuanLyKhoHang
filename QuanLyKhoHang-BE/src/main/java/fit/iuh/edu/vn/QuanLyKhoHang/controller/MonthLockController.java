package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthLock;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.User;
import fit.iuh.edu.vn.QuanLyKhoHang.service.MonthLockService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/month-locks")
@PreAuthorize("hasRole('QUAN_LY_KHO')")
public class MonthLockController {

    private final MonthLockService monthLockService;

    public MonthLockController(MonthLockService monthLockService) {
        this.monthLockService = monthLockService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<MonthLock>>> getAllLocks() {
        return ResponseEntity.ok(ApiResponse.ok(monthLockService.getAllLocks()));
    }

    @PostMapping("/lock")
    public ResponseEntity<ApiResponse<MonthLock>> lockMonth(
            @RequestParam int year,
            @RequestParam int month,
            @AuthenticationPrincipal User currentUser) {
        MonthLock lock = monthLockService.lockMonth(year, month, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Chốt sổ kho kỳ tháng " + month + "/" + year + " thành công", lock));
    }

    @PostMapping("/unlock")
    public ResponseEntity<ApiResponse<MonthLock>> unlockMonth(
            @RequestParam int year,
            @RequestParam int month,
            @AuthenticationPrincipal User currentUser) {
        MonthLock lock = monthLockService.unlockMonth(year, month, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Mở sổ kho kỳ tháng " + month + "/" + year + " thành công", lock));
    }
}
