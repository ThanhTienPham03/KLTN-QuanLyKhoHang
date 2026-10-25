package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.GoodsIssueDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GoodsIssueDetailRepository extends JpaRepository<GoodsIssueDetail, Long> {
    List<GoodsIssueDetail> findByGoodsIssueId(Long issueId);
    List<GoodsIssueDetail> findByProductId(Long productId);
}
