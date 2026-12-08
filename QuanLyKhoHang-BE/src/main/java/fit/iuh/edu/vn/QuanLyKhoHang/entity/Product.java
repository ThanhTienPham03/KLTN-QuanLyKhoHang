package fit.iuh.edu.vn.QuanLyKhoHang.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ProductStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.TrackingType;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "product_id")
    private Long id;

    @Column(name = "product_code", unique = true, nullable = false, length = 50)
    private String productCode;

    @Column(name = "product_name", nullable = false)
    private String productName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "supplier_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Supplier supplier;

    @Column(nullable = false, length = 50)
    @Builder.Default
    private String unit = "Cái";

    @Enumerated(EnumType.STRING)
    @Column(name = "tracking_type", nullable = false, length = 30)
    @Builder.Default
    private TrackingType trackingType = TrackingType.SERIAL;

    @Column(name = "unit_price", precision = 15, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal unitPrice = BigDecimal.ZERO;

    // Giá bán ra (sale_price) — tách biệt với giá nhập vào (unit_price)
    @Column(name = "sale_price", precision = 15, scale = 2)
    private BigDecimal salePrice;

    @Column(unique = true, length = 100)
    private String barcode;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean active = true;

    // Optional stock quantity cache for fast retrieval in inventory UI
    @Column(name = "stock", nullable = false)
    @Builder.Default
    private Integer stock = 0;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Backward-compatibility aliases
    public String getSku() {
        return productCode;
    }

    public void setSku(String sku) {
        this.productCode = sku;
    }

    public String getName() {
        return productName;
    }

    public void setName(String name) {
        this.productName = name;
    }

    public boolean isRequireImei() {
        return trackingType == TrackingType.SERIAL;
    }

    public void setRequireImei(boolean requireImei) {
        this.trackingType = requireImei ? TrackingType.SERIAL : TrackingType.QUANTITY;
    }

    public BigDecimal getImportPrice() {
        return unitPrice;
    }

    public void setImportPrice(BigDecimal importPrice) {
        this.unitPrice = importPrice;
    }

    public BigDecimal getSalePrice() {
        return salePrice;
    }

    public void setSalePriceValue(BigDecimal salePrice) {
        this.salePrice = salePrice;
    }

    public ProductStatus getStatus() {
        return active ? ProductStatus.DANG_BAN : ProductStatus.NGUNG_BAN;
    }

    public void setStatus(ProductStatus status) {
        this.active = (status == ProductStatus.DANG_BAN || status == ProductStatus.MOI);
    }
}
