package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.GoodsReceiptDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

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
}
