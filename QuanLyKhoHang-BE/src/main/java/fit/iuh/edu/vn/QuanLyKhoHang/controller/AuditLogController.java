package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.audit.AuditLogResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.InventoryTransaction;
import fit.iuh.edu.vn.QuanLyKhoHang.service.InventoryTransactionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "12. Nhật ký Thao tác (Audit Log)", description = "Giám sát lịch sử hành vi, nguồn gốc thay đổi và bảo mật dữ liệu của nhân sự")
@RestController
@RequestMapping("/audit-logs")
@PreAuthorize("hasRole('QUAN_LY_KHO')")
public class AuditLogController {

    private final InventoryTransactionService inventoryTransactionService;

    public AuditLogController(InventoryTransactionService inventoryTransactionService) {
        this.inventoryTransactionService = inventoryTransactionService;
    }

    @Operation(summary = "Lấy toàn bộ nhật ký thao tác biến động kho (Quản lý kho)")
    @GetMapping
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> getAllAuditLogs() {
        List<AuditLogResponse> logs = inventoryTransactionService.getAllTransactions().stream()
                .map(this::mapToAuditLogResponse)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(logs));
    }

    @Operation(summary = "Lấy nhật ký thao tác theo ID nhân viên")
    @GetMapping("/user/{userId}")
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> getLogsByUser(@PathVariable Long userId) {
        List<AuditLogResponse> logs = inventoryTransactionService.getAllTransactions().stream()
                .filter(t -> t.getEmployee() != null && t.getEmployee().getId().equals(userId))
                .map(this::mapToAuditLogResponse)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(logs));
    }

    private AuditLogResponse mapToAuditLogResponse(InventoryTransaction t) {
        UserResponse userResp = null;
        if (t.getEmployee() != null) {
            userResp = UserResponse.builder()
                    .id(t.getEmployee().getId())
                    .username(t.getEmployee().getEmail())
                    .fullName(t.getEmployee().getFullName())
                    .email(t.getEmployee().getEmail())
                    .role(t.getEmployee().getRole())
                    .active(t.getEmployee().isActive())
                    .build();
        }

        String desc = "Biến động kho";
        if (t.getProduct() != null) {
            desc += ": " + t.getProduct().getProductName();
        }
        if (t.getQuantityChange() != null) {
            desc += " (" + (t.getQuantityChange() > 0 ? "+" : "") + t.getQuantityChange() + ")";
        }

        return AuditLogResponse.builder()
                .id(t.getId())
                .user(userResp)
                .action(t.getTransactionType() != null ? t.getTransactionType().name() : "TRANSACTION")
                .entityType("INVENTORY")
                .entityId(t.getId())
                .description(desc)
                .createdAt(t.getTransactionDate())
                .build();
    }
}
