package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.ImeiSerial;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ImeiSerialRepository extends JpaRepository<ImeiSerial, Long> {
    Optional<ImeiSerial> findByCode(String code);
    boolean existsByCode(String code);
    boolean existsByCodeAndStatus(String code, String status);
    Optional<ImeiSerial> findByCodeAndStatus(String code, String status);
    List<ImeiSerial> findByReceiptDetailId(Long receiptDetailId);
    List<ImeiSerial> findByStatus(String status);

    @Query("SELECT i FROM ImeiSerial i WHERE i.receiptDetail.product.id = :productId AND i.status = 'IN'")
    List<ImeiSerial> findInStockByProductId(@Param("productId") Long productId);
}
