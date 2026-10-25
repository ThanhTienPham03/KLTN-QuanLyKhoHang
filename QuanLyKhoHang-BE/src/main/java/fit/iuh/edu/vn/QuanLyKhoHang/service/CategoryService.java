package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.category.CategoryDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Category;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public List<CategoryDTO> getAllCategories() {
        return categoryRepository.findAllWithProducts().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public CategoryDTO getCategoryById(Long id) {
        Category category = categoryRepository.findByIdWithProducts(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + id));
        return mapToDTO(category);
    }

    @Transactional
    public CategoryDTO createCategory(CategoryDTO dto) {
        String cleanName = dto.getName().trim();
        if (categoryRepository.existsByCategoryName(cleanName)) {
            throw new BadRequestException("Tên danh mục '" + cleanName + "' đã tồn tại");
        }
        String code = (dto.getCode() != null && !dto.getCode().trim().isEmpty())
                ? dto.getCode().trim().toUpperCase()
                : ("CAT-" + System.currentTimeMillis() % 100000);

        Category category = Category.builder()
                .categoryCode(code)
                .categoryName(cleanName)
                .description(dto.getDescription())
                .active(true)
                .build();
        return mapToDTO(categoryRepository.save(category));
    }

    @Transactional
    public CategoryDTO updateCategory(Long id, CategoryDTO dto) {
        Category category = categoryRepository.findByIdWithProducts(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + id));

        String cleanName = dto.getName().trim();
        if (!category.getCategoryName().equalsIgnoreCase(cleanName) && categoryRepository.existsByCategoryName(cleanName)) {
            throw new BadRequestException("Tên danh mục '" + cleanName + "' đã tồn tại");
        }

        category.setCategoryName(cleanName);
        category.setDescription(dto.getDescription());
        if (dto.getCode() != null) {
            category.setCategoryCode(dto.getCode().trim().toUpperCase());
        }
        return mapToDTO(categoryRepository.save(category));
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category category = categoryRepository.findByIdWithProducts(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + id));

        if (category.getProducts() != null && !category.getProducts().isEmpty()) {
            throw new BadRequestException("Không thể xóa danh mục đang có chứa sản phẩm");
        }
        categoryRepository.delete(category);
    }

    private CategoryDTO mapToDTO(Category c) {
        return CategoryDTO.builder()
                .id(c.getId())
                .code(c.getCategoryCode())
                .name(c.getCategoryName())
                .description(c.getDescription())
                .productCount(c.getProducts() != null ? c.getProducts().size() : 0)
                .build();
    }
}
