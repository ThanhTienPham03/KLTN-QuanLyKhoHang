package fit.iuh.edu.vn.QuanLyKhoHang.repository;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
    Optional<Category> findByCategoryCode(String categoryCode);
    Optional<Category> findByCategoryName(String categoryName);
    boolean existsByCategoryCode(String categoryCode);
    boolean existsByCategoryName(String categoryName);
    List<Category> findByActiveTrue();

    @Query("SELECT DISTINCT c FROM Category c LEFT JOIN FETCH c.products")
    List<Category> findAllWithProducts();

    @Query("SELECT c FROM Category c LEFT JOIN FETCH c.products WHERE c.id = :id")
    Optional<Category> findByIdWithProducts(@Param("id") Long id);

    // Compatibility methods
    default Optional<Category> findByName(String name) {
        return findByCategoryName(name);
    }
    default boolean existsByName(String name) {
        return existsByCategoryName(name);
    }
}
