package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.InventoryTransaction;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.InventoryTransactionRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class InventoryTransactionService {

    private final InventoryTransactionRepository inventoryTransactionRepository;

    public InventoryTransactionService(InventoryTransactionRepository inventoryTransactionRepository) {
        this.inventoryTransactionRepository = inventoryTransactionRepository;
    }

    public List<InventoryTransaction> getAllTransactions() {
        return inventoryTransactionRepository.findAllByOrderByTransactionDateDesc();
    }

    public List<InventoryTransaction> getTransactionsByProduct(Long productId) {
        return inventoryTransactionRepository.findByProductIdOrderByTransactionDateDesc(productId);
    }

    public List<InventoryTransaction> getTransactionsByUser(Long userId) {
        return inventoryTransactionRepository.findByEmployeeIdOrderByTransactionDateDesc(userId);
    }

    public List<InventoryTransaction> getTransactionsByDateRange(LocalDateTime startDate, LocalDateTime endDate) {
        return inventoryTransactionRepository.findByDateRange(startDate, endDate);
    }
}
