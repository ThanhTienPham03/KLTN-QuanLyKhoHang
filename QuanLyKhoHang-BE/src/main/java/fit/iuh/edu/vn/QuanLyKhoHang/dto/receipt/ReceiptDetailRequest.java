package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class ReceiptDetailRequest {
    @NotNull(message = "Sản phẩm không được để trống")
    private Long productId;

    @NotNull(message = "Số lượng không được để trống")
    @Min(value = 1, message = "Số lượng phải lớn hơn 0")
    private Integer quantity;

    private BigDecimal unitPrice;

    private List<String> imeiSerials = new ArrayList<>();

    public ReceiptDetailRequest() {}

    public ReceiptDetailRequest(Long productId, Integer quantity, BigDecimal unitPrice, List<String> imeiSerials) {
        this.productId = productId;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.imeiSerials = imeiSerials != null ? imeiSerials : new ArrayList<>();
    }

    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }
    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public List<String> getImeiSerials() { return imeiSerials; }
    public void setImeiSerials(List<String> imeiSerials) { this.imeiSerials = imeiSerials; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long productId;
        private Integer quantity;
        private BigDecimal unitPrice;
        private List<String> imeiSerials = new ArrayList<>();

        public Builder productId(Long productId) { this.productId = productId; return this; }
        public Builder quantity(Integer quantity) { this.quantity = quantity; return this; }
        public Builder unitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; return this; }
        public Builder imeiSerials(List<String> imeiSerials) { this.imeiSerials = imeiSerials; return this; }

        public ReceiptDetailRequest build() {
            return new ReceiptDetailRequest(productId, quantity, unitPrice, imeiSerials);
        }
    }
}
