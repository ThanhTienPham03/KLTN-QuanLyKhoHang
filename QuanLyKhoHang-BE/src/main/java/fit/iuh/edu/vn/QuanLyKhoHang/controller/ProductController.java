package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.ProductRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.ProductResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ProductStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "2. Hàng hóa & Sản phẩm (Products)", description = "Quản lý danh mục thiết bị, thông số kỹ thuật, giá vốn và định mức tồn kho")
@RestController
@RequestMapping("/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @Operation(summary = "Lấy danh sách sản phẩm (có lọc theo từ khóa, danh mục, nhà cung cấp, trạng thái)")
    @GetMapping
    public ResponseEntity<ApiResponse<List<ProductResponse>>> getAllProducts(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) ProductStatus status) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getAllProducts(keyword, categoryId, supplierId, status)));
    }

    @Operation(summary = "Chi tiết sản phẩm theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> getProductById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getProductById(id)));
    }

    @Operation(summary = "Chi tiết sản phẩm theo mã SKU hoặc Barcode")
    @GetMapping("/code/{code}")
    public ResponseEntity<ApiResponse<ProductResponse>> getProductByCode(@PathVariable String code) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getProductByCodeOrBarcode(code)));
    }

    @Operation(summary = "Lấy danh sách sản phẩm sắp hết hàng (tồn kho < ngưỡng)")
    @GetMapping("/low-stock")
    public ResponseEntity<ApiResponse<List<ProductResponse>>> getLowStockProducts(
            @RequestParam(defaultValue = "10") int threshold) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getLowStockProducts(threshold)));
    }

    @Operation(summary = "Thêm mới sản phẩm thiết bị")
    @PostMapping
    @PreAuthorize("hasAnyRole('QUAN_LY_KHO', 'NHAN_VIEN_KHO')")
    public ResponseEntity<ApiResponse<ProductResponse>> createProduct(
            @Valid @RequestBody ProductRequest req,
            @AuthenticationPrincipal Employee currentUser) {
        ProductResponse response = productService.createProduct(req, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Thêm mới sản phẩm thành công", response));
    }

    @Operation(summary = "Cập nhật thông tin sản phẩm")
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('QUAN_LY_KHO', 'NHAN_VIEN_KHO')")
    public ResponseEntity<ApiResponse<ProductResponse>> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody ProductRequest req,
            @AuthenticationPrincipal Employee currentUser) {
        ProductResponse response = productService.updateProduct(id, req, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật thông tin sản phẩm thành công", response));
    }

    @Operation(summary = "Cập nhật trạng thái kinh doanh của sản phẩm")
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('QUAN_LY_KHO', 'NHAN_VIEN_KHO')")
    public ResponseEntity<ApiResponse<ProductResponse>> updateStatus(
            @PathVariable Long id,
            @RequestParam ProductStatus status,
            @AuthenticationPrincipal Employee currentUser) {
        ProductResponse response = productService.updateStatus(id, status, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái sản phẩm thành công", response));
    }

    @Operation(summary = "Xóa sản phẩm khỏi CSDL (chỉ áp dụng nếu chưa có phát sinh nhập/xuất kho)")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('QUAN_LY_KHO', 'NHAN_VIEN_KHO')")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(
            @PathVariable Long id,
            @AuthenticationPrincipal Employee currentUser) {
        productService.deleteProduct(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Xóa sản phẩm thành công khỏi cơ sở dữ liệu", null));
    }
}
