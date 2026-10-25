package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Long> {
    Optional<Supplier> findBySupplierCode(String supplierCode);
    boolean existsBySupplierCode(String supplierCode);
    List<Supplier> findByActiveTrue();
    List<Supplier> findBySupplierNameContainingIgnoreCase(String supplierName);

    // Compatibility methods
    default Optional<Supplier> findByCode(String code) {
        return findBySupplierCode(code);
    }
    default boolean existsByCode(String code) {
        return existsBySupplierCode(code);
    }
}
