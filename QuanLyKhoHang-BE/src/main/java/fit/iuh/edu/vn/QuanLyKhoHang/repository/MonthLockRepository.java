package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthLock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MonthLockRepository extends JpaRepository<MonthLock, Long> {
    Optional<MonthLock> findByYearAndMonth(Integer year, Integer month);
    boolean existsByYearAndMonthAndLockedTrue(Integer year, Integer month);
    List<MonthLock> findAllByOrderByYearDescMonthDesc();
}
