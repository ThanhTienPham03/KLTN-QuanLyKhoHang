package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.InventoryTransaction;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, Long> {

    @Query("SELECT it FROM InventoryTransaction it " +
           "LEFT JOIN FETCH it.product " +
           "LEFT JOIN FETCH it.employee " +
           "LEFT JOIN FETCH it.serial " +
           "WHERE it.product.id = :productId " +
           "ORDER BY it.transactionDate DESC")
    List<InventoryTransaction> findByProductIdOrderByTransactionDateDesc(@Param("productId") Long productId);

    @Query("SELECT it FROM InventoryTransaction it " +
           "LEFT JOIN FETCH it.product " +
           "LEFT JOIN FETCH it.employee " +
           "LEFT JOIN FETCH it.serial " +
           "ORDER BY it.transactionDate DESC")
    List<InventoryTransaction> findAllByOrderByTransactionDateDesc();

    List<InventoryTransaction> findByReferenceCode(String referenceCode);

    @Query("SELECT it FROM InventoryTransaction it " +
           "LEFT JOIN FETCH it.product " +
           "LEFT JOIN FETCH it.employee " +
           "LEFT JOIN FETCH it.serial " +
           "WHERE it.transactionDate BETWEEN :startDate AND :endDate " +
           "ORDER BY it.transactionDate DESC")
    List<InventoryTransaction> findByDateRange(
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    @Query("SELECT it FROM InventoryTransaction it " +
           "LEFT JOIN FETCH it.product " +
           "LEFT JOIN FETCH it.employee " +
           "LEFT JOIN FETCH it.serial " +
           "WHERE it.employee.id = :employeeId " +
           "ORDER BY it.transactionDate DESC")
    List<InventoryTransaction> findByEmployeeIdOrderByTransactionDateDesc(@Param("employeeId") Long employeeId);

    @Query("SELECT COALESCE(SUM(it.quantityChange), 0) FROM InventoryTransaction it " +
           "WHERE it.product.id = :productId " +
           "AND it.transactionType = :type " +
           "AND it.transactionDate >= :startDate AND it.transactionDate < :endDate")
    Integer sumQuantityByProductAndTypeAndDateRange(
            @Param("productId") Long productId,
            @Param("type") TransactionType type,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    @Query("SELECT it.product.id, COALESCE(SUM(it.quantityChange), 0) FROM InventoryTransaction it " +
           "WHERE it.transactionType = :type " +
           "AND it.transactionDate >= :startDate AND it.transactionDate < :endDate " +
           "GROUP BY it.product.id")
    List<Object[]> sumQuantityGroupedByProductAndTypeAndDateRange(
            @Param("type") TransactionType type,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    @Query("SELECT it FROM InventoryTransaction it " +
           "LEFT JOIN FETCH it.employee " +
           "WHERE it.serial.id = :serialId " +
           "ORDER BY it.transactionDate ASC")
    List<InventoryTransaction> findBySerialIdOrderByDate(@Param("serialId") Long serialId);
}
