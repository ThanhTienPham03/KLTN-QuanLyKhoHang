package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.SystemAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SystemAuditLogRepository extends JpaRepository<SystemAuditLog, Long> {

    @Query("SELECT s FROM SystemAuditLog s LEFT JOIN FETCH s.employee ORDER BY s.createdAt DESC")
    List<SystemAuditLog> findAllWithEmployeeOrderByCreatedAtDesc();

    @Query("SELECT s FROM SystemAuditLog s LEFT JOIN FETCH s.employee WHERE s.employee.id = :employeeId ORDER BY s.createdAt DESC")
    List<SystemAuditLog> findByEmployeeIdOrderByCreatedAtDesc(@Param("employeeId") Long employeeId);
}
