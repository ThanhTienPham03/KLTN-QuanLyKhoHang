package fit.iuh.edu.vn.QuanLyKhoHang.dto.product;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ProductStatus;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductResponse {
    private Long id;
    private String sku;
    private String name;
    private Long categoryId;
    private String categoryName;
    private Long supplierId;
    private String supplierName;
    private boolean requireImei;
    private Integer stock;
    private BigDecimal importPrice;
    // Giá bán ra (tách biệt với giá nhập)
    private BigDecimal salePrice;
    private ProductStatus status;
    private String description;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private boolean hasTransactions;
    private boolean canDelete;
}
