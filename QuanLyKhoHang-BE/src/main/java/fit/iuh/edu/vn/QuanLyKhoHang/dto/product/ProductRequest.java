package fit.iuh.edu.vn.QuanLyKhoHang.dto.product;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ProductStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductRequest {

    @NotBlank(message = "Mã SKU không được để trống")
    private String sku;

    @NotBlank(message = "Tên sản phẩm không được để trống")
    private String name;

    @NotNull(message = "Danh mục không được để trống")
    private Long categoryId;

    private Long supplierId;

    @Builder.Default
    private boolean requireImei = true;

    private BigDecimal importPrice;

    // Giá bán ra — không bắt buộc, mặc định null nếu chưa thiết lập
    private BigDecimal salePrice;

    @Builder.Default
    private ProductStatus status = ProductStatus.MOI;

    private String description;
}
