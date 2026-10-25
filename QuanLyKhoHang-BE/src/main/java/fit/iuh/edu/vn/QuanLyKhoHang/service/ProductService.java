package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.ProductRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.ProductResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Category;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Product;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ProductStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.CategoryRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public ProductService(ProductRepository productRepository, CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    public List<ProductResponse> getAllProducts(String keyword, Long categoryId, ProductStatus status) {
        List<Product> products;
        if (keyword != null && !keyword.trim().isEmpty()) {
            products = productRepository.searchByKeyword(keyword.trim());
        } else if (categoryId != null) {
            products = productRepository.findByCategoryId(categoryId);
        } else if (status != null) {
            products = productRepository.findByStatus(status);
        } else {
            products = productRepository.findAll();
        }

        return products.stream()
                .filter(p -> categoryId == null || (p.getCategory() != null && p.getCategory().getId().equals(categoryId)))
                .filter(p -> status == null || p.getStatus() == status)
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));
        return mapToResponse(product);
    }

    public List<ProductResponse> getLowStockProducts(int threshold) {
        return productRepository.findLowStockProducts(threshold).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest req, Employee currentUser) {
        if (productRepository.existsBySku(req.getSku())) {
            throw new BadRequestException("Mã SKU '" + req.getSku() + "' đã tồn tại trong hệ thống");
        }

        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + req.getCategoryId()));

        Product product = Product.builder()
                .productCode(req.getSku().toUpperCase().trim())
                .productName(req.getName())
                .category(category)
                .unit("Cái")
                .stock(0)
                .unitPrice(req.getImportPrice() != null ? req.getImportPrice() : java.math.BigDecimal.ZERO)
                .barcode(req.getSku().toUpperCase().trim())
                .active(req.getStatus() == null || req.getStatus() == ProductStatus.DANG_BAN)
                .build();
        product.setRequireImei(req.isRequireImei());

        Product saved = productRepository.save(product);
        return mapToResponse(saved);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest req, Employee currentUser) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));

        if (!product.getSku().equalsIgnoreCase(req.getSku()) && productRepository.existsBySku(req.getSku())) {
            throw new BadRequestException("Mã SKU '" + req.getSku() + "' đã tồn tại");
        }

        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + req.getCategoryId()));

        product.setSku(req.getSku().toUpperCase().trim());
        product.setName(req.getName());
        product.setCategory(category);
        product.setRequireImei(req.isRequireImei());
        product.setImportPrice(req.getImportPrice());
        product.setStatus(req.getStatus());

        Product saved = productRepository.save(product);
        return mapToResponse(saved);
    }

    @Transactional
    public ProductResponse updateStatus(Long id, ProductStatus status, Employee currentUser) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));

        product.setStatus(status);
        Product saved = productRepository.save(product);
        return mapToResponse(saved);
    }

    public ProductResponse mapToResponse(Product p) {
        return ProductResponse.builder()
                .id(p.getId())
                .sku(p.getSku())
                .name(p.getName())
                .categoryId(p.getCategory() != null ? p.getCategory().getId() : null)
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                .requireImei(p.isRequireImei())
                .stock(p.getStock())
                .importPrice(p.getImportPrice())
                .status(p.getStatus())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }
}
