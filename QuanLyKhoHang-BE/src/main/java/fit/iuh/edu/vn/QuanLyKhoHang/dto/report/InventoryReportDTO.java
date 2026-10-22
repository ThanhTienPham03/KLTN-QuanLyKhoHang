package fit.iuh.edu.vn.QuanLyKhoHang.dto.report;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ProductStatus;
import lombok.*;
import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InventoryReportDTO {
    private Long productId;
    private String sku;
    private String name;
    private String categoryName;
    private Integer stock;
    private BigDecimal importPrice;
    private BigDecimal totalValue;
    private ProductStatus status;
    private boolean lowStock;
}
