package fit.iuh.edu.vn.QuanLyKhoHang.dto.product;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ProductStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class ProductRequest {
    @NotBlank(message = "Mã SKU không được để trống")
    private String sku;

    @NotBlank(message = "Tên sản phẩm không được để trống")
    private String name;

    @NotNull(message = "Danh mục không được để trống")
    private Long categoryId;

    private boolean requireImei = true;

    private BigDecimal importPrice;

    private ProductStatus status = ProductStatus.DANG_BAN;

    private String description;

    public ProductRequest() {}

    public ProductRequest(String sku, String name, Long categoryId, boolean requireImei, BigDecimal importPrice, ProductStatus status, String description) {
        this.sku = sku;
        this.name = name;
        this.categoryId = categoryId;
        this.requireImei = requireImei;
        this.importPrice = importPrice;
        this.status = status != null ? status : ProductStatus.DANG_BAN;
        this.description = description;
    }

    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Long getCategoryId() { return categoryId; }
    public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }
    public boolean isRequireImei() { return requireImei; }
    public void setRequireImei(boolean requireImei) { this.requireImei = requireImei; }
    public BigDecimal getImportPrice() { return importPrice; }
    public void setImportPrice(BigDecimal importPrice) { this.importPrice = importPrice; }
    public ProductStatus getStatus() { return status; }
    public void setStatus(ProductStatus status) { this.status = status; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private String sku;
        private String name;
        private Long categoryId;
        private boolean requireImei = true;
        private BigDecimal importPrice;
        private ProductStatus status = ProductStatus.DANG_BAN;
        private String description;

        public Builder sku(String sku) { this.sku = sku; return this; }
        public Builder name(String name) { this.name = name; return this; }
        public Builder categoryId(Long categoryId) { this.categoryId = categoryId; return this; }
        public Builder requireImei(boolean requireImei) { this.requireImei = requireImei; return this; }
        public Builder importPrice(BigDecimal importPrice) { this.importPrice = importPrice; return this; }
        public Builder status(ProductStatus status) { this.status = status; return this; }
        public Builder description(String description) { this.description = description; return this; }

        public ProductRequest build() {
            return new ProductRequest(sku, name, categoryId, requireImei, importPrice, status, description);
        }
    }
}
