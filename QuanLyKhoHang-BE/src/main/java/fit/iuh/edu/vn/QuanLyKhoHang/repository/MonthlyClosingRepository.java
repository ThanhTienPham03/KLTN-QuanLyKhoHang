package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthlyClosing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MonthlyClosingRepository extends JpaRepository<MonthlyClosing, Long> {

    Optional<MonthlyClosing> findByClosingYearAndClosingMonth(Integer year, Integer month);

    boolean existsByClosingYearAndClosingMonth(Integer year, Integer month);

    @Query("SELECT mc FROM MonthlyClosing mc LEFT JOIN FETCH mc.closedBy ORDER BY mc.closingYear DESC, mc.closingMonth DESC")
    List<MonthlyClosing> findAllWithClosedBy();

    @Query("SELECT mc FROM MonthlyClosing mc " +
           "LEFT JOIN FETCH mc.closedBy " +
           "LEFT JOIN FETCH mc.details d " +
           "LEFT JOIN FETCH d.product p " +
           "LEFT JOIN FETCH p.category " +
           "WHERE mc.closingYear = :year AND mc.closingMonth = :month")
    Optional<MonthlyClosing> findByYearAndMonthWithDetails(@Param("year") Integer year, @Param("month") Integer month);
}
