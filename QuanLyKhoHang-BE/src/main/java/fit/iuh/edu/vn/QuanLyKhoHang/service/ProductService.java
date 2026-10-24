package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.ProductRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.ProductResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Category;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Product;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.User;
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
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final AuditLogService auditLogService;

    public ProductService(ProductRepository productRepository, CategoryRepository categoryRepository,
            AuditLogService auditLogService) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.auditLogService = auditLogService;
    }

    public List<ProductResponse> getAllProducts(String keyword, Long categoryId, ProductStatus status) {
        List<Product> products;

        // Nếu có keyword, tìm theo keyword trước, sau đó lọc thêm category/status nếu
        // cần
        if (keyword != null && !keyword.trim().isEmpty()) {
            products = productRepository.searchByKeywordWithCategory(keyword.trim());
        } else if (categoryId != null) {
            products = productRepository.findByCategoryIdWithCategory(categoryId);
        } else if (status != null) {
            products = productRepository.findByStatusWithCategory(status);
        } else {
            products = productRepository.findAllWithCategory();
        }

        return products.stream()
                .filter(p -> categoryId == null
                        || (p.getCategory() != null && p.getCategory().getId().equals(categoryId)))
                .filter(p -> status == null || p.getStatus() == status)
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));
        return mapToResponse(product);
    }

    public List<ProductResponse> getLowStockProducts(int threshold) {
        return productRepository.findLowStockProducts(threshold).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest req, User currentUser) {
        String cleanSku = req.getSku().toUpperCase().trim();
        if (productRepository.existsBySku(cleanSku)) {
            throw new BadRequestException("Mã SKU '" + cleanSku + "' đã tồn tại trong hệ thống");
        }

        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(
                        () -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + req.getCategoryId()));

        // Tồn kho ban đầu luôn là 0. Tồn kho chỉ được gia tăng qua phiếu nhập kho đã
        // phê duyệt
        Product product = Product.builder()
                .sku(cleanSku)
                .name(req.getName().trim())
                .category(category)
                .requireImei(req.isRequireImei())
                .stock(0)
                .importPrice(req.getImportPrice())
                .status(req.getStatus() != null ? req.getStatus() : ProductStatus.DANG_BAN)
                .description(req.getDescription())
                .build();

        Product saved = productRepository.save(product);
        auditLogService.log(currentUser, "THEM_SAN_PHAM", "PRODUCT", saved.getId(),
                "Thêm mới sản phẩm " + saved.getName() + " (SKU: " + saved.getSku() + ")");

        return mapToResponse(saved);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest req, User currentUser) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));

        String cleanSku = req.getSku().toUpperCase().trim();
        if (!product.getSku().equalsIgnoreCase(cleanSku) && productRepository.existsBySku(cleanSku)) {
            throw new BadRequestException("Mã SKU '" + cleanSku + "' đã được sử dụng bởi sản phẩm khác");
        }

        // Kiểm tra logic: không cho phép đổi cơ chế quản lý IMEI khi đang có tồn kho
        if (product.isRequireImei() != req.isRequireImei() && product.getStock() > 0) {
            throw new BadRequestException("Không thể thay đổi quy tắc quản lý IMEI khi sản phẩm đang có tồn kho ("
                    + product.getStock() + " thiết bị)");
        }

        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(
                        () -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + req.getCategoryId()));

        product.setSku(cleanSku);
        product.setName(req.getName().trim());
        product.setCategory(category);
        product.setRequireImei(req.isRequireImei());
        product.setImportPrice(req.getImportPrice());
        product.setStatus(req.getStatus());
        product.setDescription(req.getDescription());

        Product saved = productRepository.save(product);
        auditLogService.log(currentUser, "SUA_SAN_PHAM", "PRODUCT", saved.getId(),
                "Cập nhật thông tin sản phẩm " + saved.getName());

        return mapToResponse(saved);
    }

    @Transactional
    public ProductResponse updateStatus(Long id, ProductStatus status, User currentUser) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));

        product.setStatus(status);
        Product saved = productRepository.save(product);
        auditLogService.log(currentUser, "DOI_TRANG_THAI_SP", "PRODUCT", saved.getId(),
                "Đổi trạng thái sản phẩm " + saved.getName() + " thành " + status);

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
                .description(p.getDescription())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }
}
