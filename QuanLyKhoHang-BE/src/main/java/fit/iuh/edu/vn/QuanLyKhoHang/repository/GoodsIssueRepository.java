package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.GoodsIssue;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface GoodsIssueRepository extends JpaRepository<GoodsIssue, Long> {

    Optional<GoodsIssue> findByIssueCode(String issueCode);
    boolean existsByIssueCode(String issueCode);

    List<GoodsIssue> findByStatusOrderByIssueDateDesc(ReceiptStatus status);
    List<GoodsIssue> findAllByOrderByIssueDateDesc();

    @Query("SELECT DISTINCT i FROM GoodsIssue i " +
           "LEFT JOIN FETCH i.createdBy " +
           "LEFT JOIN FETCH i.confirmedBy " +
           "LEFT JOIN FETCH i.details d " +
           "LEFT JOIN FETCH d.product " +
           "ORDER BY i.issueDate DESC")
    List<GoodsIssue> findAllWithDetailsOrderByIssueDateDesc();

    @Query("SELECT DISTINCT i FROM GoodsIssue i " +
           "LEFT JOIN FETCH i.createdBy " +
           "LEFT JOIN FETCH i.confirmedBy " +
           "LEFT JOIN FETCH i.details d " +
           "LEFT JOIN FETCH d.product " +
           "WHERE i.status = :status " +
           "ORDER BY i.issueDate DESC")
    List<GoodsIssue> findByStatusWithDetailsOrderByIssueDateDesc(@Param("status") ReceiptStatus status);

    @Query("SELECT i FROM GoodsIssue i " +
           "LEFT JOIN FETCH i.createdBy " +
           "LEFT JOIN FETCH i.confirmedBy " +
           "LEFT JOIN FETCH i.details d " +
           "LEFT JOIN FETCH d.product " +
           "WHERE i.id = :id")
    Optional<GoodsIssue> findByIdWithDetails(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM GoodsIssue i " +
           "LEFT JOIN FETCH i.createdBy " +
           "LEFT JOIN FETCH i.confirmedBy " +
           "LEFT JOIN FETCH i.details d " +
           "LEFT JOIN FETCH d.product " +
           "WHERE i.id = :id")
    Optional<GoodsIssue> findByIdWithDetailsForUpdate(@Param("id") Long id);

    @Query("SELECT COALESCE(SUM(d.quantity), 0) FROM GoodsIssueDetail d " +
           "WHERE d.product.id = :productId AND d.goodsIssue.status = :status")
    int sumQuantityByProductIdAndIssueStatus(@Param("productId") Long productId, @Param("status") ReceiptStatus status);

    @Query("SELECT COUNT(i) FROM GoodsIssue i WHERE i.issueDate >= :startOfDay AND i.issueDate < :endOfDay")
    long countByDate(@Param("startOfDay") LocalDateTime startOfDay, @Param("endOfDay") LocalDateTime endOfDay);

    @Query("SELECT COUNT(i) FROM GoodsIssue i WHERE i.status = :status")
    long countByStatus(@Param("status") ReceiptStatus status);

    @Query("SELECT COUNT(i) FROM GoodsIssue i WHERE i.status = :status " +
           "AND COALESCE(i.confirmedAt, i.issueDate) >= :startDate " +
           "AND COALESCE(i.confirmedAt, i.issueDate) < :endDate")
    long countByStatusAndDateRange(
            @Param("status") ReceiptStatus status,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("SELECT COALESCE(SUM(d.lineTotal), 0) FROM GoodsIssue i JOIN i.details d WHERE i.status = :status")
    java.math.BigDecimal sumLineTotalByStatus(@Param("status") ReceiptStatus status);

    @Query("SELECT COALESCE(SUM(d.lineTotal), 0) FROM GoodsIssue i JOIN i.details d WHERE i.status = :status " +
           "AND COALESCE(i.confirmedAt, i.issueDate) >= :startDate " +
           "AND COALESCE(i.confirmedAt, i.issueDate) < :endDate")
    java.math.BigDecimal sumLineTotalByStatusAndDateRange(
            @Param("status") ReceiptStatus status,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);
}
