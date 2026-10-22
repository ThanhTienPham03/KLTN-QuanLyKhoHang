package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.ImeiSerial;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ImeiSerialRepository extends JpaRepository<ImeiSerial, Long> {

    Optional<ImeiSerial> findByCode(String code);

    boolean existsByCode(String code);

    List<ImeiSerial> findByProductIdAndStatus(Long productId, ImeiStatus status);

    List<ImeiSerial> findByImportDetailId(Long importDetailId);

    List<ImeiSerial> findByExportDetailId(Long exportDetailId);

    @Query("SELECT i.code FROM ImeiSerial i WHERE i.product.id = :productId AND i.status = 'IN_STOCK' ORDER BY i.id ASC")
    List<String> findInStockCodesByProductId(@Param("productId") Long productId);

    @Query("SELECT i FROM ImeiSerial i WHERE i.product.id = :productId AND i.status = 'IN_STOCK'")
    List<ImeiSerial> findInStockByProductId(@Param("productId") Long productId);

    @Modifying
    @Query("DELETE FROM ImeiSerial i WHERE i.importDetail.id = :detailId AND i.status = 'PENDING_IN'")
    void deletePendingByImportDetailId(@Param("detailId") Long detailId);
}
