package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.GoodsIssueDetail;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface GoodsIssueDetailRepository extends JpaRepository<GoodsIssueDetail, Long> {
    List<GoodsIssueDetail> findByGoodsIssueId(Long issueId);
    List<GoodsIssueDetail> findByProductId(Long productId);

    @Query("SELECT COALESCE(SUM(d.quantity), 0) FROM GoodsIssueDetail d " +
           "WHERE d.product.id = :productId AND d.goodsIssue.status = :status")
    int sumQuantityByProductIdAndIssueStatus(
            @Param("productId") Long productId,
            @Param("status") ReceiptStatus status
    );

    @Query("SELECT d.product.id, COALESCE(gi.confirmedAt, gi.issueDate), d.quantity " +
           "FROM GoodsIssueDetail d JOIN d.goodsIssue gi " +
           "WHERE gi.status = :status " +
           "AND COALESCE(gi.confirmedAt, gi.issueDate) >= :startDate " +
           "AND COALESCE(gi.confirmedAt, gi.issueDate) < :endDate")
    List<Object[]> findApprovedIssueLinesInDateRange(
            @Param("status") ReceiptStatus status,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("SELECT d.product.id, COALESCE(SUM(d.quantity), 0) " +
           "FROM GoodsIssueDetail d JOIN d.goodsIssue gi " +
           "WHERE gi.status = :status " +
           "GROUP BY d.product.id")
    List<Object[]> sumApprovedQuantityGroupedByProduct(@Param("status") ReceiptStatus status);

    @Query("SELECT MIN(COALESCE(gi.confirmedAt, gi.issueDate)) " +
           "FROM GoodsIssue gi WHERE gi.status = :status")
    LocalDateTime findEarliestApprovedIssueDate(@Param("status") ReceiptStatus status);
}
