package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.InventoryTransaction;
import fit.iuh.edu.vn.QuanLyKhoHang.service.InventoryTransactionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@Tag(name = "7. Thẻ kho & Biến động Tồn (Inventory Transactions)", description = "Sổ cái thẻ kho ghi nhận mọi biến động nhập, xuất và thay đổi lượng tồn")
@RestController
@RequestMapping("/inventory-transactions")
public class InventoryTransactionController {

    private final InventoryTransactionService inventoryTransactionService;

    public InventoryTransactionController(InventoryTransactionService inventoryTransactionService) {
        this.inventoryTransactionService = inventoryTransactionService;
    }

    @Operation(summary = "Lấy toàn bộ lịch sử biến động kho")
    @GetMapping
    public ResponseEntity<ApiResponse<List<InventoryTransaction>>> getAllTransactions() {
        List<InventoryTransaction> list = inventoryTransactionService.getAllTransactions();
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách biến động kho thành công", list));
    }

    @Operation(summary = "Lấy chi tiết thẻ kho theo ID sản phẩm")
    @GetMapping("/product/{productId}")
    public ResponseEntity<ApiResponse<List<InventoryTransaction>>> getTransactionsByProduct(
            @PathVariable Long productId) {
        List<InventoryTransaction> list = inventoryTransactionService.getTransactionsByProduct(productId);
        return ResponseEntity.ok(ApiResponse.success("Lấy thẻ kho sản phẩm thành công", list));
    }

    @Operation(summary = "Truy vấn lịch sử biến động kho theo khoảng thời gian")
    @GetMapping("/date-range")
    public ResponseEntity<ApiResponse<List<InventoryTransaction>>> getTransactionsByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {
        List<InventoryTransaction> list = inventoryTransactionService.getTransactionsByDateRange(startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách biến động theo khoảng thời gian thành công", list));
    }
}
