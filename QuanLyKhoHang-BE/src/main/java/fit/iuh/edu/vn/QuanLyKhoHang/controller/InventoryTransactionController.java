package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.InventoryTransaction;
import fit.iuh.edu.vn.QuanLyKhoHang.service.InventoryTransactionService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/inventory-transactions")
public class InventoryTransactionController {

    private final InventoryTransactionService inventoryTransactionService;

    public InventoryTransactionController(InventoryTransactionService inventoryTransactionService) {
        this.inventoryTransactionService = inventoryTransactionService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<InventoryTransaction>>> getAllTransactions() {
        List<InventoryTransaction> list = inventoryTransactionService.getAllTransactions();
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách biến động kho thành công", list));
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<ApiResponse<List<InventoryTransaction>>> getTransactionsByProduct(
            @PathVariable Long productId) {
        List<InventoryTransaction> list = inventoryTransactionService.getTransactionsByProduct(productId);
        return ResponseEntity.ok(ApiResponse.success("Lấy thẻ kho sản phẩm thành công", list));
    }

    @GetMapping("/date-range")
    public ResponseEntity<ApiResponse<List<InventoryTransaction>>> getTransactionsByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {
        List<InventoryTransaction> list = inventoryTransactionService.getTransactionsByDateRange(startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách biến động theo khoảng thời gian thành công", list));
    }
}
