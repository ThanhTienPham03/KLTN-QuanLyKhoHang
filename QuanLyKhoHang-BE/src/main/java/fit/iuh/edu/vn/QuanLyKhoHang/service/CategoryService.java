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
    private final WarehouseEventPublisher eventPublisher;

    public CategoryService(CategoryRepository categoryRepository, WarehouseEventPublisher eventPublisher) {
        this.categoryRepository = categoryRepository;
        this.eventPublisher = eventPublisher;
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
        while ((dto.getCode() == null || dto.getCode().trim().isEmpty()) && categoryRepository.existsByCategoryCode(code)) {
            code = "CAT-" + (System.nanoTime() % 1000000);
        }
        if (categoryRepository.existsByCategoryCode(code)) {
            throw new BadRequestException("Mã danh mục '" + code + "' đã tồn tại");
        }

        Category category = Category.builder()
                .categoryCode(code)
                .categoryName(cleanName)
                .description(dto.getDescription())
                .active(true)
                .build();
        Category saved = categoryRepository.save(category);
        eventPublisher.publish("CATEGORY_CHANGED", "CATEGORY", saved.getId(), saved.getCategoryCode(), "CREATED",
                "Danh mục " + saved.getCategoryName() + " vừa được tạo");
        return mapToDTO(saved);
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
        if (dto.getCode() != null && !dto.getCode().trim().isEmpty()) {
            String newCode = dto.getCode().trim().toUpperCase();
            if (!newCode.equalsIgnoreCase(category.getCategoryCode()) && categoryRepository.existsByCategoryCode(newCode)) {
                throw new BadRequestException("Mã danh mục '" + newCode + "' đã tồn tại");
            }
            category.setCategoryCode(newCode);
        }
        Category saved = categoryRepository.save(category);
        eventPublisher.publish("CATEGORY_CHANGED", "CATEGORY", saved.getId(), saved.getCategoryCode(), "UPDATED",
                "Danh mục " + saved.getCategoryName() + " vừa được cập nhật");
        return mapToDTO(saved);
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category category = categoryRepository.findByIdWithProducts(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + id));

        if (category.getProducts() != null && !category.getProducts().isEmpty()) {
            throw new BadRequestException("Không thể xóa danh mục đang có chứa sản phẩm");
        }
        String code = category.getCategoryCode();
        String name = category.getCategoryName();
        categoryRepository.delete(category);
        eventPublisher.publish("CATEGORY_CHANGED", "CATEGORY", id, code, "DELETED",
                "Danh mục " + name + " đã bị xóa");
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
