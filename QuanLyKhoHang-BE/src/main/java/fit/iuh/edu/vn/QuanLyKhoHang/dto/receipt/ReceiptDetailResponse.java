package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class ReceiptDetailResponse {
    private Long id;
    private Long productId;
    private String productSku;
    private String productName;
    private Integer quantity;
    private BigDecimal unitPrice;
    private BigDecimal totalPrice;
    private List<String> imeiSerials = new ArrayList<>();

    public ReceiptDetailResponse() {}

    public ReceiptDetailResponse(Long id, Long productId, String productSku, String productName, Integer quantity, BigDecimal unitPrice, BigDecimal totalPrice, List<String> imeiSerials) {
        this.id = id;
        this.productId = productId;
        this.productSku = productSku;
        this.productName = productName;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.totalPrice = totalPrice;
        this.imeiSerials = imeiSerials != null ? imeiSerials : new ArrayList<>();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }
    public String getProductSku() { return productSku; }
    public void setProductSku(String productSku) { this.productSku = productSku; }
    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }
    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public BigDecimal getTotalPrice() { return totalPrice; }
    public void setTotalPrice(BigDecimal totalPrice) { this.totalPrice = totalPrice; }
    public List<String> getImeiSerials() { return imeiSerials; }
    public void setImeiSerials(List<String> imeiSerials) { this.imeiSerials = imeiSerials; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long id;
        private Long productId;
        private String productSku;
        private String productName;
        private Integer quantity;
        private BigDecimal unitPrice;
        private BigDecimal totalPrice;
        private List<String> imeiSerials = new ArrayList<>();

        public Builder id(Long id) { this.id = id; return this; }
        public Builder productId(Long productId) { this.productId = productId; return this; }
        public Builder productSku(String productSku) { this.productSku = productSku; return this; }
        public Builder productName(String productName) { this.productName = productName; return this; }
        public Builder quantity(Integer quantity) { this.quantity = quantity; return this; }
        public Builder unitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; return this; }
        public Builder totalPrice(BigDecimal totalPrice) { this.totalPrice = totalPrice; return this; }
        public Builder imeiSerials(List<String> imeiSerials) { this.imeiSerials = imeiSerials; return this; }

        public ReceiptDetailResponse build() {
            return new ReceiptDetailResponse(id, productId, productSku, productName, quantity, unitPrice, totalPrice, imeiSerials);
        }
    }
}
