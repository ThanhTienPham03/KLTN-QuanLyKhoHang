package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.GoodsReceipt;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface GoodsReceiptRepository extends JpaRepository<GoodsReceipt, Long> {

    Optional<GoodsReceipt> findByReceiptCode(String receiptCode);
    boolean existsByReceiptCode(String receiptCode);

    List<GoodsReceipt> findByStatusOrderByReceiptDateDesc(ReceiptStatus status);
    List<GoodsReceipt> findAllByOrderByReceiptDateDesc();

    @Query("SELECT r FROM GoodsReceipt r " +
           "LEFT JOIN FETCH r.supplier " +
           "LEFT JOIN FETCH r.createdBy " +
           "LEFT JOIN FETCH r.confirmedBy " +
           "LEFT JOIN FETCH r.details d " +
           "LEFT JOIN FETCH d.product " +
           "WHERE r.id = :id")
    Optional<GoodsReceipt> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT COUNT(r) FROM GoodsReceipt r WHERE r.receiptDate >= :startOfDay AND r.receiptDate < :endOfDay")
    long countByDate(@Param("startOfDay") LocalDateTime startOfDay, @Param("endOfDay") LocalDateTime endOfDay);

    @Query("SELECT COUNT(r) FROM GoodsReceipt r WHERE r.status = :status")
    long countByStatus(@Param("status") ReceiptStatus status);

    @Query("SELECT COALESCE(SUM(d.lineTotal), 0) FROM GoodsReceipt r JOIN r.details d WHERE r.status = :status")
    java.math.BigDecimal sumLineTotalByStatus(@Param("status") ReceiptStatus status);

    @Query("SELECT COUNT(r) FROM GoodsReceipt r WHERE r.status IN :statuses")
    long countByStatusIn(@Param("statuses") java.util.Collection<ReceiptStatus> statuses);
}
