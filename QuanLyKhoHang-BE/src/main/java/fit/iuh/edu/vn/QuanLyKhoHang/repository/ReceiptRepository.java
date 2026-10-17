package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.Receipt;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ReceiptRepository extends JpaRepository<Receipt, Long> {

    Optional<Receipt> findByCode(String code);
    boolean existsByCode(String code);

    List<Receipt> findAllByOrderByCreatedAtDesc();

    List<Receipt> findByStatusOrderByCreatedAtDesc(ReceiptStatus status);

    List<Receipt> findByTypeOrderByCreatedAtDesc(ReceiptType type);

    List<Receipt> findByTypeAndStatusOrderByCreatedAtDesc(ReceiptType type, ReceiptStatus status);

    List<Receipt> findByCreatedByIdOrderByCreatedAtDesc(Long userId);

    long countByStatus(ReceiptStatus status);

    /** Đếm số phiếu theo loại và tháng/năm để tạo mã phiếu tự động */
    @Query("SELECT COUNT(r) FROM Receipt r WHERE r.type = :type " +
           "AND YEAR(r.createdAt) = :year AND MONTH(r.createdAt) = :month")
    long countByTypeAndYearAndMonth(@Param("type") ReceiptType type,
                                    @Param("year") int year,
                                    @Param("month") int month);

    /** Báo cáo nhập-xuất-tồn theo tháng */
    @Query("SELECT r FROM Receipt r WHERE r.status = 'DA_DUYET' " +
           "AND YEAR(r.createdAt) = :year AND MONTH(r.createdAt) = :month")
    List<Receipt> findApprovedByYearAndMonth(@Param("year") int year,
                                            @Param("month") int month);

    @Query("SELECT r FROM Receipt r WHERE YEAR(r.createdAt) = :year AND MONTH(r.createdAt) = :month")
    List<Receipt> findByYearAndMonth(@Param("year") int year,
                                     @Param("month") int month);

    List<Receipt> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime start, LocalDateTime end);
}
