package fit.iuh.edu.vn.QuanLyKhoHang.dto.report;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ProductStatus;
import java.math.BigDecimal;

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

    public InventoryReportDTO() {}

    public InventoryReportDTO(Long productId, String sku, String name, String categoryName, Integer stock, BigDecimal importPrice, BigDecimal totalValue, ProductStatus status, boolean lowStock) {
        this.productId = productId;
        this.sku = sku;
        this.name = name;
        this.categoryName = categoryName;
        this.stock = stock;
        this.importPrice = importPrice;
        this.totalValue = totalValue;
        this.status = status;
        this.lowStock = lowStock;
    }

    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }
    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCategoryName() { return categoryName; }
    public void setCategoryName(String categoryName) { this.categoryName = categoryName; }
    public Integer getStock() { return stock; }
    public void setStock(Integer stock) { this.stock = stock; }
    public BigDecimal getImportPrice() { return importPrice; }
    public void setImportPrice(BigDecimal importPrice) { this.importPrice = importPrice; }
    public BigDecimal getTotalValue() { return totalValue; }
    public void setTotalPrice(BigDecimal totalValue) { this.totalValue = totalValue; }
    public ProductStatus getStatus() { return status; }
    public void setStatus(ProductStatus status) { this.status = status; }
    public boolean isLowStock() { return lowStock; }
    public void setLowStock(boolean lowStock) { this.lowStock = lowStock; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long productId;
        private String sku;
        private String name;
        private String categoryName;
        private Integer stock;
        private BigDecimal importPrice;
        private BigDecimal totalValue;
        private ProductStatus status;
        private boolean lowStock;

        public Builder productId(Long productId) { this.productId = productId; return this; }
        public Builder sku(String sku) { this.sku = sku; return this; }
        public Builder name(String name) { this.name = name; return this; }
        public Builder categoryName(String categoryName) { this.categoryName = categoryName; return this; }
        public Builder stock(Integer stock) { this.stock = stock; return this; }
        public Builder importPrice(BigDecimal importPrice) { this.importPrice = importPrice; return this; }
        public Builder totalValue(BigDecimal totalValue) { this.totalValue = totalValue; return this; }
        public Builder status(ProductStatus status) { this.status = status; return this; }
        public Builder lowStock(boolean lowStock) { this.lowStock = lowStock; return this; }

        public InventoryReportDTO build() {
            return new InventoryReportDTO(productId, sku, name, categoryName, stock, importPrice, totalValue, status, lowStock);
        }
    }
}
