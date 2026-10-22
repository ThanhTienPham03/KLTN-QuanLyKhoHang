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

    @Query("SELECT DISTINCT r FROM Receipt r " +
           "LEFT JOIN FETCH r.supplier " +
           "LEFT JOIN FETCH r.createdBy " +
           "LEFT JOIN FETCH r.approvedBy " +
           "LEFT JOIN FETCH r.details d " +
           "LEFT JOIN FETCH d.product " +
           "ORDER BY r.createdAt DESC")
    List<Receipt> findAllWithDetails();

    @Query("SELECT DISTINCT r FROM Receipt r " +
           "LEFT JOIN FETCH r.supplier " +
           "LEFT JOIN FETCH r.createdBy " +
           "LEFT JOIN FETCH r.approvedBy " +
           "LEFT JOIN FETCH r.details d " +
           "LEFT JOIN FETCH d.product " +
           "WHERE r.type = :type ORDER BY r.createdAt DESC")
    List<Receipt> findByTypeWithDetails(@Param("type") ReceiptType type);

    @Query("SELECT DISTINCT r FROM Receipt r " +
           "LEFT JOIN FETCH r.supplier " +
           "LEFT JOIN FETCH r.createdBy " +
           "LEFT JOIN FETCH r.approvedBy " +
           "LEFT JOIN FETCH r.details d " +
           "LEFT JOIN FETCH d.product " +
           "WHERE r.status = :status ORDER BY r.createdAt DESC")
    List<Receipt> findByStatusWithDetails(@Param("status") ReceiptStatus status);

    @Query("SELECT DISTINCT r FROM Receipt r " +
           "LEFT JOIN FETCH r.supplier " +
           "LEFT JOIN FETCH r.createdBy " +
           "LEFT JOIN FETCH r.approvedBy " +
           "LEFT JOIN FETCH r.details d " +
           "LEFT JOIN FETCH d.product " +
           "WHERE r.type = :type AND r.status = :status ORDER BY r.createdAt DESC")
    List<Receipt> findByTypeAndStatusWithDetails(@Param("type") ReceiptType type, @Param("status") ReceiptStatus status);

    @Query("SELECT DISTINCT r FROM Receipt r " +
           "LEFT JOIN FETCH r.supplier " +
           "LEFT JOIN FETCH r.createdBy " +
           "LEFT JOIN FETCH r.approvedBy " +
           "LEFT JOIN FETCH r.details d " +
           "LEFT JOIN FETCH d.product " +
           "WHERE r.id = :id")
    Optional<Receipt> findByIdWithDetails(@Param("id") Long id);

    long countByStatus(ReceiptStatus status);

    /** Đếm số phiếu theo loại và tháng/năm để sinh mã phiếu tự động */
    @Query("SELECT COUNT(r) FROM Receipt r WHERE r.type = :type " +
           "AND YEAR(r.createdAt) = :year AND MONTH(r.createdAt) = :month")
    long countByTypeAndYearAndMonth(@Param("type") ReceiptType type,
                                    @Param("year") int year,
                                    @Param("month") int month);

    /** Đếm số phiếu đang chờ duyệt trong tháng để kiểm tra điều kiện chốt sổ kho */
    @Query("SELECT COUNT(r) FROM Receipt r WHERE r.status = 'CHO_DUYET' " +
           "AND YEAR(r.createdAt) = :year AND MONTH(r.createdAt) = :month")
    long countPendingByYearAndMonth(@Param("year") int year,
                                    @Param("month") int month);

    /** Lấy danh sách phiếu đã duyệt theo tháng/năm để tính toán báo cáo */
    @Query("SELECT DISTINCT r FROM Receipt r LEFT JOIN FETCH r.details d LEFT JOIN FETCH d.product " +
           "WHERE r.status = 'DA_DUYET' AND YEAR(r.createdAt) = :year AND MONTH(r.createdAt) = :month")
    List<Receipt> findApprovedByYearAndMonth(@Param("year") int year,
                                            @Param("month") int month);

    @Query("SELECT r FROM Receipt r WHERE YEAR(r.createdAt) = :year AND MONTH(r.createdAt) = :month")
    List<Receipt> findByYearAndMonth(@Param("year") int year,
                                     @Param("month") int month);

    List<Receipt> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime start, LocalDateTime end);
}
