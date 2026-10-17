package fit.iuh.edu.vn.QuanLyKhoHang.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "receipt_details")
public class ReceiptDetail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receipt_id", nullable = false)
    private Receipt receipt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    private Integer quantity;

    private BigDecimal unitPrice;

    @OneToMany(mappedBy = "receiptDetail", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ImeiSerial> imeiSerials = new ArrayList<>();

    public ReceiptDetail() {}

    public ReceiptDetail(Long id, Receipt receipt, Product product, Integer quantity, BigDecimal unitPrice, List<ImeiSerial> imeiSerials) {
        this.id = id;
        this.receipt = receipt;
        this.product = product;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.imeiSerials = imeiSerials != null ? imeiSerials : new ArrayList<>();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Receipt getReceipt() { return receipt; }
    public void setReceipt(Receipt receipt) { this.receipt = receipt; }
    public Product getProduct() { return product; }
    public void setProduct(Product product) { this.product = product; }
    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public List<ImeiSerial> getImeiSerials() { return imeiSerials; }
    public void setImeiSerials(List<ImeiSerial> imeiSerials) { this.imeiSerials = imeiSerials; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long id;
        private Receipt receipt;
        private Product product;
        private Integer quantity;
        private BigDecimal unitPrice;
        private List<ImeiSerial> imeiSerials = new ArrayList<>();

        public Builder id(Long id) { this.id = id; return this; }
        public Builder receipt(Receipt receipt) { this.receipt = receipt; return this; }
        public Builder product(Product product) { this.product = product; return this; }
        public Builder quantity(Integer quantity) { this.quantity = quantity; return this; }
        public Builder unitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; return this; }
        public Builder imeiSerials(List<ImeiSerial> imeiSerials) { this.imeiSerials = imeiSerials; return this; }

        public ReceiptDetail build() {
            return new ReceiptDetail(id, receipt, product, quantity, unitPrice, imeiSerials);
        }
    }
}
