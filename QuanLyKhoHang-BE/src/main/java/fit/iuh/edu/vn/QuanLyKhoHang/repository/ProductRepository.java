package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.Product;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ProductStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.Set;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    Optional<Product> findByProductCode(String productCode);
    Optional<Product> findByBarcode(String barcode);
    boolean existsByProductCode(String productCode);
    boolean existsByBarcode(String barcode);

    @Query("SELECT p FROM Product p LEFT JOIN FETCH p.category LEFT JOIN FETCH p.supplier WHERE p.id = :id")
    Optional<Product> findByIdWithCategory(@Param("id") Long id);

    @Query("SELECT p FROM Product p LEFT JOIN FETCH p.category LEFT JOIN FETCH p.supplier ORDER BY COALESCE(p.updatedAt, p.createdAt) DESC, p.id DESC")
    List<Product> findAllWithCategory();

    @Query("SELECT p FROM Product p LEFT JOIN FETCH p.category LEFT JOIN FETCH p.supplier WHERE p.active = true ORDER BY COALESCE(p.updatedAt, p.createdAt) DESC, p.id DESC")
    List<Product> findByActiveTrueWithCategory();

    @Query("SELECT p FROM Product p LEFT JOIN FETCH p.category LEFT JOIN FETCH p.supplier WHERE p.active = false ORDER BY COALESCE(p.updatedAt, p.createdAt) DESC, p.id DESC")
    List<Product> findByActiveFalseWithCategory();

    @Query("SELECT p FROM Product p LEFT JOIN FETCH p.category LEFT JOIN FETCH p.supplier WHERE p.category.id = :categoryId ORDER BY COALESCE(p.updatedAt, p.createdAt) DESC, p.id DESC")
    List<Product> findByCategoryIdWithCategory(@Param("categoryId") Long categoryId);

    @Query("SELECT p FROM Product p LEFT JOIN FETCH p.category LEFT JOIN FETCH p.supplier WHERE p.supplier.id = :supplierId ORDER BY COALESCE(p.updatedAt, p.createdAt) DESC, p.id DESC")
    List<Product> findBySupplierIdWithCategory(@Param("supplierId") Long supplierId);

    @Query("SELECT p FROM Product p LEFT JOIN FETCH p.category LEFT JOIN FETCH p.supplier WHERE " +
           "LOWER(p.productName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(p.productCode) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(p.barcode) LIKE LOWER(CONCAT('%', :keyword, '%')) ORDER BY COALESCE(p.updatedAt, p.createdAt) DESC, p.id DESC")
    List<Product> searchByKeywordWithCategory(@Param("keyword") String keyword);

    @Query("SELECT p FROM Product p LEFT JOIN FETCH p.category LEFT JOIN FETCH p.supplier WHERE p.stock <= :threshold AND p.active = true ORDER BY COALESCE(p.updatedAt, p.createdAt) DESC, p.id DESC")
    List<Product> findLowStockProducts(@Param("threshold") int threshold);

    @Query("SELECT COUNT(p) FROM Product p WHERE p.stock <= :threshold AND p.active = true")
    long countByStockLessThanEqualAndActiveTrue(@Param("threshold") int threshold);

    @Query("SELECT COALESCE(SUM(p.stock), 0) FROM Product p")
    Long sumTotalStock();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.stock <= 0")
    Long countOutOfStock();

    @Query("SELECT COALESCE(SUM(p.stock * p.unitPrice), 0) FROM Product p")
    java.math.BigDecimal sumTotalInventoryValue();

    @org.springframework.data.jpa.repository.Modifying(flushAutomatically = true)
    @Query("UPDATE Product p SET p.stock = p.stock + :quantity WHERE p.id = :id")
    int increaseStock(@Param("id") Long id, @Param("quantity") int quantity);

    @org.springframework.data.jpa.repository.Modifying(flushAutomatically = true)
    @Query("UPDATE Product p SET p.stock = p.stock - :quantity WHERE p.id = :id AND p.stock >= :quantity")
    int decreaseStockIfSufficient(@Param("id") Long id, @Param("quantity") int quantity);

    /**
     * Kiểm tra một sản phẩm đã có phát sinh nhập kho, xuất kho hoặc quản lý serial/giao dịch nào chưa
     */
    @Query("SELECT CASE WHEN COUNT(p) > 0 THEN true ELSE false END FROM Product p WHERE p.id = :productId AND (" +
           "EXISTS (SELECT 1 FROM GoodsReceiptDetail grd WHERE grd.product.id = p.id) OR " +
           "EXISTS (SELECT 1 FROM GoodsIssueDetail gid WHERE gid.product.id = p.id) OR " +
           "EXISTS (SELECT 1 FROM ProductSerial ps WHERE ps.product.id = p.id) OR " +
           "EXISTS (SELECT 1 FROM InventoryTransaction it WHERE it.product.id = p.id) OR " +
           "EXISTS (SELECT 1 FROM MonthlyClosingDetail mcd WHERE mcd.product.id = p.id) OR " +
           "p.stock > 0)")
    boolean hasTransactions(@Param("productId") Long productId);

    boolean existsBySupplierId(Long supplierId);

    /**
     * Lấy toàn bộ ID sản phẩm đã có phát sinh giao dịch để tránh N+1 query khi hiển thị danh sách
     */
    @Query("SELECT DISTINCT p.id FROM Product p WHERE " +
           "EXISTS (SELECT 1 FROM GoodsReceiptDetail grd WHERE grd.product.id = p.id) OR " +
           "EXISTS (SELECT 1 FROM GoodsIssueDetail gid WHERE gid.product.id = p.id) OR " +
           "EXISTS (SELECT 1 FROM ProductSerial ps WHERE ps.product.id = p.id) OR " +
           "EXISTS (SELECT 1 FROM InventoryTransaction it WHERE it.product.id = p.id) OR " +
           "EXISTS (SELECT 1 FROM MonthlyClosingDetail mcd WHERE mcd.product.id = p.id) OR " +
           "p.stock > 0")
    Set<Long> findProductIdsWithTransactions();

    // Compatibility methods for ProductService
    default Optional<Product> findBySku(String sku) {
        return findByProductCode(sku);
    }
    default boolean existsBySku(String sku) {
        return existsByProductCode(sku);
    }
    default List<Product> searchByKeyword(String keyword) {
        return searchByKeywordWithCategory(keyword);
    }
    default List<Product> findByCategoryId(Long categoryId) {
        return findByCategoryIdWithCategory(categoryId);
    }
    default List<Product> findByStatus(ProductStatus status) {
        if (status == ProductStatus.DANG_BAN || status == ProductStatus.MOI) {
            return findByActiveTrueWithCategory();
        }
        if (status == ProductStatus.NGUNG_BAN) {
            return findByActiveFalseWithCategory();
        }
        return findAllWithCategory();
    }
}
