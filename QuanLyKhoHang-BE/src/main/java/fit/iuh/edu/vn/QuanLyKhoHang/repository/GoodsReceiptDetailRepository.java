package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.GoodsReceiptDetail;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface GoodsReceiptDetailRepository extends JpaRepository<GoodsReceiptDetail, Long> {
    List<GoodsReceiptDetail> findByGoodsReceiptId(Long receiptId);
    List<GoodsReceiptDetail> findByProductId(Long productId);

    @Query("SELECT d FROM GoodsReceiptDetail d " +
           "LEFT JOIN FETCH d.goodsReceipt gr " +
           "LEFT JOIN FETCH gr.supplier " +
           "WHERE d.product.id = :productId " +
           "ORDER BY gr.receiptDate DESC")
    List<GoodsReceiptDetail> findRecentReceiptDetailsByProductId(@Param("productId") Long productId);

    @Query("SELECT d.product.id, COALESCE(gr.confirmedAt, gr.receiptDate), d.quantity, " +
           "COALESCE(d.lineTotal, d.unitCost * d.quantity) " +
           "FROM GoodsReceiptDetail d JOIN d.goodsReceipt gr " +
           "WHERE gr.status = :status " +
           "AND COALESCE(gr.confirmedAt, gr.receiptDate) >= :startDate " +
           "AND COALESCE(gr.confirmedAt, gr.receiptDate) < :endDate")
    List<Object[]> findApprovedReceiptLinesInDateRange(
            @Param("status") ReceiptStatus status,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("SELECT d.product.id, COALESCE(SUM(d.quantity), 0) " +
           "FROM GoodsReceiptDetail d JOIN d.goodsReceipt gr " +
           "WHERE gr.status = :status " +
           "GROUP BY d.product.id")
    List<Object[]> sumApprovedQuantityGroupedByProduct(@Param("status") ReceiptStatus status);

    @Query("SELECT MIN(COALESCE(gr.confirmedAt, gr.receiptDate)) " +
           "FROM GoodsReceipt gr WHERE gr.status = :status")
    LocalDateTime findEarliestApprovedReceiptDate(@Param("status") ReceiptStatus status);
}
