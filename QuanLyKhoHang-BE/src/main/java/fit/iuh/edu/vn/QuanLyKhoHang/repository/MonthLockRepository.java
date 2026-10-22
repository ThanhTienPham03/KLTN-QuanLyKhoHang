package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthLock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MonthLockRepository extends JpaRepository<MonthLock, Long> {
    Optional<MonthLock> findByYearAndMonth(Integer year, Integer month);
    boolean existsByYearAndMonthAndLockedTrue(Integer year, Integer month);

    @Query("SELECT m FROM MonthLock m LEFT JOIN FETCH m.lockedBy ORDER BY m.year DESC, m.month DESC")
    List<MonthLock> findAllByOrderByYearDescMonthDesc();
}
