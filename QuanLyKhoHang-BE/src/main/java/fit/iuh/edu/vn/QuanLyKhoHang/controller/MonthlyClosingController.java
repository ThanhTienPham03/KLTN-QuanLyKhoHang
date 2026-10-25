package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthlyClosing;
import fit.iuh.edu.vn.QuanLyKhoHang.service.MonthlyClosingService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/monthly-closings")
public class MonthlyClosingController {

    private final MonthlyClosingService monthlyClosingService;

    public MonthlyClosingController(MonthlyClosingService monthlyClosingService) {
        this.monthlyClosingService = monthlyClosingService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<MonthlyClosing>>> getAllClosings() {
        List<MonthlyClosing> list = monthlyClosingService.getAllClosings();
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách chốt sổ thành công", list));
    }

    @GetMapping("/{year}/{month}")
    public ResponseEntity<ApiResponse<MonthlyClosing>> getClosing(
            @PathVariable Integer year,
            @PathVariable Integer month) {
        return monthlyClosingService.getClosing(year, month)
                .map(c -> ResponseEntity.ok(ApiResponse.success("Lấy thông tin chốt sổ thành công", c)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{year}/{month}")
    @PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<MonthlyClosing>> closeMonth(
            @PathVariable Integer year,
            @PathVariable Integer month,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal Employee currentUser) {
        String note = (body != null) ? body.get("note") : null;
        MonthlyClosing closing = monthlyClosingService.closeMonth(year, month, note, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Chốt sổ kỳ kho thành công", closing));
    }
}
