package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.GoodsIssueDetail;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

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
}
