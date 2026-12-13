package fit.iuh.edu.vn.QuanLyKhoHang.dto.report;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccountingNxtRowDTO {
    private Long productId;
    private String sku;
    private String name;
    private String categoryName;
    private Integer openingQuantity;
    private BigDecimal openingValue;
    private Integer receivedQuantity;
    private BigDecimal receivedValue;
    private Integer issuedQuantity;
    private BigDecimal issuedUnitCost;
    private BigDecimal issuedValue;
    private Integer closingQuantity;
    private BigDecimal closingUnitCost;
    private BigDecimal closingValue;
    private boolean frozen;
}
