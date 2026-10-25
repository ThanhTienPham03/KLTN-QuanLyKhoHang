package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.ProductSerial;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductSerialRepository extends JpaRepository<ProductSerial, Long> {

    Optional<ProductSerial> findBySerialNumber(String serialNumber);
    boolean existsBySerialNumber(String serialNumber);

    List<ProductSerial> findByProductIdAndStatus(Long productId, ImeiStatus status);

    @Query("SELECT ps FROM ProductSerial ps WHERE ps.product.id = :productId AND ps.status = 'IN_STOCK'")
    List<ProductSerial> findInStockByProductId(@Param("productId") Long productId);

    @Query("SELECT ps FROM ProductSerial ps WHERE ps.serialNumber IN :serials")
    List<ProductSerial> findBySerialNumberIn(@Param("serials") List<String> serials);

    List<ProductSerial> findByProductId(Long productId);

    @Query("SELECT COUNT(ps) FROM ProductSerial ps WHERE ps.product.id = :productId AND ps.status = 'IN_STOCK'")
    long countInStockByProductId(@Param("productId") Long productId);
}
