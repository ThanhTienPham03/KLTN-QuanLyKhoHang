package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    Optional<Employee> findByEmployeeCode(String employeeCode);
    Optional<Employee> findByEmail(String email);
    Optional<Employee> findByEmailIgnoreCase(String email);
    boolean existsByEmployeeCode(String employeeCode);
    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);
    boolean existsByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    java.util.List<Employee> findByRole(fit.iuh.edu.vn.QuanLyKhoHang.enums.Role role);
}
