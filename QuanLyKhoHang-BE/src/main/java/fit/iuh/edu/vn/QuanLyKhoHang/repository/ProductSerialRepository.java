package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.ProductSerial;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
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
    long countByProductIdAndStatus(Long productId, ImeiStatus status);

    @Query("SELECT ps FROM ProductSerial ps WHERE ps.product.id = :productId AND ps.status = 'IN_STOCK'")
    List<ProductSerial> findInStockByProductId(@Param("productId") Long productId);

    @Query("SELECT ps FROM ProductSerial ps WHERE ps.serialNumber IN :serials")
    List<ProductSerial> findBySerialNumberIn(@Param("serials") List<String> serials);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ps FROM ProductSerial ps WHERE ps.serialNumber IN :serials")
    List<ProductSerial> findBySerialNumberInForUpdate(@Param("serials") List<String> serials);

    List<ProductSerial> findByProductId(Long productId);

    @Query("SELECT ps FROM ProductSerial ps " +
           "LEFT JOIN FETCH ps.product p " +
           "LEFT JOIN FETCH p.category " +
           "LEFT JOIN FETCH ps.receiptDetail rd " +
           "LEFT JOIN FETCH rd.goodsReceipt gr " +
           "LEFT JOIN FETCH gr.supplier")
    List<ProductSerial> findAllWithDetails();

    @Query("SELECT ps FROM ProductSerial ps " +
           "LEFT JOIN FETCH ps.product p " +
           "LEFT JOIN FETCH p.category " +
           "LEFT JOIN FETCH ps.receiptDetail rd " +
           "LEFT JOIN FETCH rd.goodsReceipt gr " +
           "LEFT JOIN FETCH gr.supplier " +
           "LEFT JOIN FETCH gr.createdBy " +
           "LEFT JOIN FETCH gr.confirmedBy " +
           "LEFT JOIN FETCH ps.issueDetail id " +
           "LEFT JOIN FETCH id.goodsIssue gi " +
           "LEFT JOIN FETCH gi.createdBy " +
           "LEFT JOIN FETCH gi.confirmedBy " +
           "WHERE UPPER(TRIM(ps.serialNumber)) = UPPER(TRIM(:serialNumber))")
    Optional<ProductSerial> findBySerialNumberWithTrace(@Param("serialNumber") String serialNumber);
}
