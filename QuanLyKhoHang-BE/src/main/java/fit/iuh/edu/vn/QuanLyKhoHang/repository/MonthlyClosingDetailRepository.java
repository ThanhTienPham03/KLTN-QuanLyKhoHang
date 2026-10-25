package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthlyClosingDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MonthlyClosingDetailRepository extends JpaRepository<MonthlyClosingDetail, Long> {
    List<MonthlyClosingDetail> findByMonthlyClosingId(Long closingId);
    List<MonthlyClosingDetail> findByProductId(Long productId);
}
