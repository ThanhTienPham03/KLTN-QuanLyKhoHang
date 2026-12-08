package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.ProductRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.ProductResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Category;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Product;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Supplier;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ProductStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.CategoryRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.ProductRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.SupplierRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final WarehouseEventPublisher eventPublisher;

    public ProductService(ProductRepository productRepository,
                          CategoryRepository categoryRepository,
                          SupplierRepository supplierRepository,
                          WarehouseEventPublisher eventPublisher) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.supplierRepository = supplierRepository;
        this.eventPublisher = eventPublisher;
    }

    public List<ProductResponse> getAllProducts(String keyword, Long categoryId, ProductStatus status) {
        return getAllProducts(keyword, categoryId, null, status);
    }

    public List<ProductResponse> getAllProducts(String keyword, Long categoryId, Long supplierId, ProductStatus status) {
        List<Product> products;

        // Nếu có keyword, tìm theo keyword trước, sau đó lọc thêm category/supplier/status nếu cần
        if (keyword != null && !keyword.trim().isEmpty()) {
            products = productRepository.searchByKeywordWithCategory(keyword.trim());
        } else if (categoryId != null) {
            products = productRepository.findByCategoryIdWithCategory(categoryId);
        } else if (supplierId != null) {
            products = productRepository.findBySupplierIdWithCategory(supplierId);
        } else if (status != null) {
            products = productRepository.findByStatus(status);
        } else {
            products = productRepository.findAllWithCategory();
        }

        Set<Long> productIdsWithTransactions = productRepository.findProductIdsWithTransactions();

        return products.stream()
                .filter(p -> categoryId == null
                        || (p.getCategory() != null && p.getCategory().getId().equals(categoryId)))
                .filter(p -> supplierId == null
                        || (p.getSupplier() != null && p.getSupplier().getId().equals(supplierId)))
                .filter(p -> status == null || p.getStatus() == status)
                .map(p -> {
                    boolean hasTx = productIdsWithTransactions.contains(p.getId())
                            || (p.getStock() != null && p.getStock() > 0);
                    return mapToResponse(p, hasTx);
                })
                .collect(Collectors.toList());
    }

    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));
        boolean hasTx = (product.getStock() != null && product.getStock() > 0)
                || productRepository.hasTransactions(id);
        return mapToResponse(product, hasTx);
    }

    public ProductResponse getProductByCodeOrBarcode(String identifier) {
        if (identifier == null || identifier.trim().isEmpty()) {
            throw new BadRequestException("Mã sản phẩm hoặc barcode không được để trống");
        }
        String clean = identifier.trim();
        java.util.Optional<Product> opt = productRepository.findByProductCode(clean);
        if (opt.isEmpty()) {
            opt = productRepository.findByBarcode(clean);
        }
        if (opt.isEmpty()) {
            try {
                Long numId = Long.parseLong(clean);
                opt = productRepository.findByIdWithCategory(numId);
            } catch (NumberFormatException ignored) {}
        }
        if (opt.isEmpty()) {
            List<Product> matches = productRepository.searchByKeywordWithCategory(clean);
            if (!matches.isEmpty()) {
                opt = java.util.Optional.of(matches.get(0));
            }
        }
        Product product = opt.orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với mã/barcode: " + identifier));
        boolean hasTx = (product.getStock() != null && product.getStock() > 0)
                || productRepository.hasTransactions(product.getId());
        return mapToResponse(product, hasTx);
    }

    public List<ProductResponse> getLowStockProducts(int threshold) {
        Set<Long> productIdsWithTransactions = productRepository.findProductIdsWithTransactions();
        return productRepository.findLowStockProducts(threshold).stream()
                .map(p -> {
                    boolean hasTx = productIdsWithTransactions.contains(p.getId())
                            || (p.getStock() != null && p.getStock() > 0);
                    return mapToResponse(p, hasTx);
                })
                .collect(Collectors.toList());
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest req, Employee currentUser) {
        String cleanSku = req.getSku().toUpperCase().trim();
        if (productRepository.existsBySku(cleanSku)) {
            throw new BadRequestException("Mã SKU '" + cleanSku + "' đã tồn tại trong hệ thống");
        }

        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(
                        () -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + req.getCategoryId()));

        Supplier supplier = null;
        if (req.getSupplierId() != null) {
            supplier = supplierRepository.findById(req.getSupplierId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Không tìm thấy nhà cung cấp với ID: " + req.getSupplierId()));
        }

        // Tồn kho ban đầu luôn là 0. Tồn kho chỉ được gia tăng qua phiếu nhập kho đã phê duyệt
        Product product = Product.builder()
                .productCode(cleanSku)
                .productName(req.getName().trim())
                .category(category)
                .supplier(supplier)
                .unit("Cái")
                .stock(0)
                .unitPrice(req.getImportPrice() != null ? req.getImportPrice() : java.math.BigDecimal.ZERO)
                .salePrice(req.getSalePrice())
                .barcode(cleanSku)
                .active(req.getStatus() == null || req.getStatus() == ProductStatus.DANG_BAN || req.getStatus() == ProductStatus.MOI)
                .description(req.getDescription())
                .build();
        product.setRequireImei(req.isRequireImei());

        Product saved = productRepository.save(product);
        eventPublisher.publish(
                "PRODUCT_CREATED",
                "PRODUCT",
                saved.getId(),
                saved.getSku(),
                saved.getStatus() != null ? saved.getStatus().name() : "MOI",
                "Sản phẩm mới " + saved.getName() + " (" + saved.getSku() + ") vừa được thêm",
                currentUser
        );
        return mapToResponse(saved, false);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest req, Employee currentUser) {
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

        Supplier supplier = product.getSupplier();
        if (req.getSupplierId() != null) {
            supplier = supplierRepository.findById(req.getSupplierId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Không tìm thấy nhà cung cấp với ID: " + req.getSupplierId()));
        }

        product.setSku(cleanSku);
        product.setName(req.getName().trim());
        product.setCategory(category);
        product.setSupplier(supplier);
        product.setRequireImei(req.isRequireImei());
        product.setImportPrice(req.getImportPrice());
        product.setSalePriceValue(req.getSalePrice());
        product.setStatus(req.getStatus());
        product.setDescription(req.getDescription());

        Product saved = productRepository.save(product);
        boolean hasTx = (saved.getStock() != null && saved.getStock() > 0)
                || productRepository.hasTransactions(id);
        eventPublisher.publish(
                "PRODUCT_UPDATED",
                "PRODUCT",
                saved.getId(),
                saved.getSku(),
                saved.getStatus() != null ? saved.getStatus().name() : null,
                "Thông tin sản phẩm " + saved.getName() + " (" + saved.getSku() + ") vừa được cập nhật",
                currentUser
        );
        return mapToResponse(saved, hasTx);
    }

    @Transactional
    public ProductResponse updateStatus(Long id, ProductStatus status, Employee currentUser) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));

        product.setStatus(status);
        Product saved = productRepository.save(product);
        boolean hasTx = (saved.getStock() != null && saved.getStock() > 0)
                || productRepository.hasTransactions(id);
        eventPublisher.publish(
                "PRODUCT_STATUS_CHANGED",
                "PRODUCT",
                saved.getId(),
                saved.getSku(),
                saved.getStatus() != null ? saved.getStatus().name() : null,
                "Trạng thái sản phẩm " + saved.getName() + " vừa được cập nhật",
                currentUser
        );
        return mapToResponse(saved, hasTx);
    }

    @Transactional
    public void deleteProduct(Long id, Employee currentUser) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));

        boolean hasTx = (product.getStock() != null && product.getStock() > 0)
                || productRepository.hasTransactions(id);
        if (hasTx) {
            throw new BadRequestException("Sản phẩm '" + product.getName() + "' (Mã: " + product.getSku()
                    + ") đã phát sinh nhập/xuất kho hoặc có lịch sử giao dịch. Không thể xóa khỏi cơ sở dữ liệu!");
        }

        String deletedSku = product.getSku();
        String deletedName = product.getName();
        productRepository.delete(product);
        eventPublisher.publish(
                "PRODUCT_DELETED",
                "PRODUCT",
                id,
                deletedSku,
                "DELETED",
                "Sản phẩm " + deletedName + " (" + deletedSku + ") đã bị xóa khỏi danh mục",
                currentUser
        );
    }

    public ProductResponse mapToResponse(Product p) {
        boolean hasTx = (p.getStock() != null && p.getStock() > 0)
                || (p.getId() != null && productRepository.hasTransactions(p.getId()));
        return mapToResponse(p, hasTx);
    }

    public ProductResponse mapToResponse(Product p, boolean hasTx) {
        return ProductResponse.builder()
                .id(p.getId())
                .sku(p.getSku())
                .name(p.getName())
                .categoryId(p.getCategory() != null ? p.getCategory().getId() : null)
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                .supplierId(p.getSupplier() != null ? p.getSupplier().getId() : null)
                .supplierName(p.getSupplier() != null ? p.getSupplier().getSupplierName() : null)
                .requireImei(p.isRequireImei())
                .stock(p.getStock())
                .importPrice(p.getImportPrice())
                .salePrice(p.getSalePrice())
                .status(p.getStatus())
                .description(p.getDescription())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .hasTransactions(hasTx)
                .canDelete(!hasTx)
                .build();
    }
}
