package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.audit.AuditLogResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.InventoryTransaction;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Product;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.SystemAuditLog;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.TransactionType;
import fit.iuh.edu.vn.QuanLyKhoHang.service.InventoryTransactionService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.SystemAuditLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Tag(name = "12. Nhật ký Thao tác (Audit Log)", description = "Giám sát lịch sử hành vi, nguồn gốc thay đổi và bảo mật dữ liệu của nhân sự")
@RestController
@RequestMapping("/audit-logs")
@PreAuthorize("hasRole('QUAN_LY_KHO')")
public class AuditLogController {

    private final InventoryTransactionService inventoryTransactionService;
    private final SystemAuditLogService systemAuditLogService;

    public AuditLogController(
            InventoryTransactionService inventoryTransactionService,
            SystemAuditLogService systemAuditLogService) {
        this.inventoryTransactionService = inventoryTransactionService;
        this.systemAuditLogService = systemAuditLogService;
    }

    @Operation(summary = "Lấy toàn bộ nhật ký thao tác biến động kho và đăng nhập (Quản lý kho)")
    @GetMapping
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> getAllAuditLogs() {
        List<InventoryTransaction> transactions = inventoryTransactionService.getAllTransactions();
        List<SystemAuditLog> systemLogs = systemAuditLogService.getAllLogs();
        List<AuditLogResponse> logs = mergeAndSortLogs(aggregateTransactions(transactions), systemLogs);
        return ResponseEntity.ok(ApiResponse.ok(logs));
    }

    @Operation(summary = "Lấy nhật ký thao tác theo ID nhân viên")
    @GetMapping("/user/{userId}")
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> getLogsByUser(@PathVariable Long userId) {
        List<InventoryTransaction> transactions = inventoryTransactionService.getAllTransactions().stream()
                .filter(t -> t.getEmployee() != null && t.getEmployee().getId().equals(userId))
                .toList();
        List<SystemAuditLog> systemLogs = systemAuditLogService.getLogsByUser(userId);
        List<AuditLogResponse> logs = mergeAndSortLogs(aggregateTransactions(transactions), systemLogs);
        return ResponseEntity.ok(ApiResponse.ok(logs));
    }

    private List<AuditLogResponse> mergeAndSortLogs(
            List<AuditLogResponse> transactionLogs,
            List<SystemAuditLog> systemLogs) {
        List<AuditLogResponse> merged = new ArrayList<>();
        if (transactionLogs != null) {
            merged.addAll(transactionLogs);
        }
        if (systemLogs != null) {
            for (SystemAuditLog s : systemLogs) {
                merged.add(mapSystemLogToResponse(s));
            }
        }
        merged.sort(Comparator.comparing(
                AuditLogResponse::getCreatedAt,
                Comparator.nullsLast(Comparator.reverseOrder())
        ));
        return merged;
    }

    private AuditLogResponse mapSystemLogToResponse(SystemAuditLog s) {
        Employee emp = s.getEmployee();
        UserResponse userResp = null;
        if (emp != null) {
            userResp = UserResponse.builder()
                    .id(emp.getId())
                    .username(emp.getEmployeeCode() != null ? emp.getEmployeeCode() : emp.getEmail())
                    .fullName(emp.getFullName())
                    .email(emp.getEmail())
                    .role(emp.getRole())
                    .active(emp.isActive())
                    .build();
        }
        return AuditLogResponse.builder()
                .id(s.getId())
                .user(userResp)
                .action(s.getAction())
                .entityType(s.getEntityType())
                .entityId(emp != null ? emp.getId() : s.getId())
                .description(s.getDescription())
                .ipAddress(s.getIpAddress())
                .createdAt(s.getCreatedAt())
                .build();
    }

    /**
     * Tối ưu hóa và khử trùng dữ liệu nhật ký:
     * Nhóm các biến động kho theo Mã phiếu (hoặc nhân viên + sản phẩm + loại giao dịch + thời điểm)
     * Để tránh tình trạng mỗi số Serial/IMEI tạo ra 1 dòng nhật ký trùng lặp làm rác màn hình.
     */
    private List<AuditLogResponse> aggregateTransactions(List<InventoryTransaction> transactions) {
        if (transactions == null || transactions.isEmpty()) {
            return Collections.emptyList();
        }

        // LinkedHashMap bảo toàn thứ tự thời gian mới nhất (DESC)
        Map<String, GroupData> grouped = new LinkedHashMap<>();

        for (InventoryTransaction t : transactions) {
            String refCode = t.getReferenceCode() != null ? t.getReferenceCode().trim() : "";
            Long empId = t.getEmployee() != null ? t.getEmployee().getId() : 0L;
            Long prodId = t.getProduct() != null ? t.getProduct().getId() : 0L;
            String transType = t.getTransactionType() != null ? t.getTransactionType().name() : "TRANSACTION";

            String groupKey;
            if (!refCode.isEmpty()) {
                // Có mã phiếu: nhóm theo mã phiếu + sản phẩm + loại biến động
                groupKey = "REF_" + refCode + "_" + prodId + "_" + transType;
            } else {
                // Không có mã phiếu: gom nhóm theo nhân viên + sản phẩm + loại + thời điểm (làm tròn theo phút)
                LocalDateTime date = t.getTransactionDate() != null ? t.getTransactionDate() : LocalDateTime.now();
                String minuteKey = date.truncatedTo(ChronoUnit.MINUTES).toString();
                groupKey = "TIME_" + empId + "_" + prodId + "_" + transType + "_" + minuteKey;
            }

            GroupData data = grouped.computeIfAbsent(groupKey, k -> new GroupData(t));
            data.addTransaction(t);
        }

        List<AuditLogResponse> result = new ArrayList<>();
        for (GroupData data : grouped.values()) {
            result.add(data.toResponse());
        }
        return result;
    }

    private static class GroupData {
        private final InventoryTransaction first;
        private LocalDateTime latestDate;
        private int totalQuantity = 0;
        private final Set<String> serials = new LinkedHashSet<>();

        public GroupData(InventoryTransaction first) {
            this.first = first;
            this.latestDate = first.getTransactionDate();
        }

        public void addTransaction(InventoryTransaction t) {
            int qty = (t.getQuantityChange() != null)
                    ? t.getQuantityChange()
                    : (t.getTransactionType() == TransactionType.ISSUE ? -1 : 1);
            totalQuantity += qty;

            if (t.getTransactionDate() != null) {
                if (latestDate == null || t.getTransactionDate().isAfter(latestDate)) {
                    latestDate = t.getTransactionDate();
                }
            }

            if (t.getSerial() != null && t.getSerial().getSerialNumber() != null) {
                String sn = t.getSerial().getSerialNumber().trim();
                if (!sn.isEmpty()) {
                    serials.add(sn);
                }
            }
        }

        public AuditLogResponse toResponse() {
            UserResponse userResp = null;
            if (first.getEmployee() != null) {
                userResp = UserResponse.builder()
                        .id(first.getEmployee().getId())
                        .username(first.getEmployee().getEmail())
                        .fullName(first.getEmployee().getFullName())
                        .email(first.getEmployee().getEmail())
                        .role(first.getEmployee().getRole())
                        .active(first.getEmployee().isActive())
                        .build();
            }

            Product product = first.getProduct();
            String prodName = product != null ? product.getProductName() : "Sản phẩm";
            String sku = product != null ? (product.getBarcode() != null ? product.getBarcode() : product.getProductCode()) : null;
            TransactionType type = first.getTransactionType();
            String refCode = first.getReferenceCode();

            String actionType;
            String actionLabel;
            if (type == TransactionType.RECEIPT) {
                actionType = "NHAP_KHO";
                actionLabel = "Nhập kho";
            } else if (type == TransactionType.ISSUE) {
                actionType = "XUAT_KHO";
                actionLabel = "Xuất kho";
            } else if (type == TransactionType.ADJUSTMENT) {
                actionType = "DIEU_CHINH";
                actionLabel = "Điều chỉnh kho";
            } else {
                actionType = type != null ? type.name() : "BIEN_DONG";
                actionLabel = "Biến động kho";
            }

            StringBuilder desc = new StringBuilder();
            desc.append(actionLabel).append(": ").append(prodName);
            String qtySign = totalQuantity > 0 ? "+" : "";
            desc.append(" (").append(qtySign).append(totalQuantity).append(")");

            if (refCode != null && !refCode.isBlank()) {
                desc.append(" • Mã phiếu: ").append(refCode);
            }

            if (!serials.isEmpty()) {
                desc.append(" [").append(serials.size()).append(" Serial/IMEI]");
            }

            return AuditLogResponse.builder()
                    .id(first.getId())
                    .user(userResp)
                    .action(actionType)
                    .entityType("INVENTORY")
                    .entityId(product != null ? product.getId() : first.getId())
                    .referenceCode(refCode)
                    .productName(prodName)
                    .sku(sku)
                    .quantityChange(totalQuantity)
                    .serials(new ArrayList<>(serials))
                    .description(desc.toString())
                    .createdAt(latestDate != null ? latestDate : first.getTransactionDate())
                    .build();
        }
    }
}
