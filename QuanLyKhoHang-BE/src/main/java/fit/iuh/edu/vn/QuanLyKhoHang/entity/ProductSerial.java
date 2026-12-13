package fit.iuh.edu.vn.QuanLyKhoHang.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "product_serials", indexes = {
        @Index(name = "idx_serial_number", columnList = "serial_number", unique = true),
        @Index(name = "idx_product_serial_status", columnList = "product_id, status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class ProductSerial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "serial_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "category", "supplier"})
    private Product product;

    @Column(name = "serial_number", nullable = false, unique = true, length = 100)
    private String serialNumber;

    @Column(length = 100)
    private String barcode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private ImeiStatus status = ImeiStatus.PENDING_IN;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receipt_detail_id")
    @JsonIgnore
    private GoodsReceiptDetail receiptDetail;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "issue_detail_id")
    @JsonIgnore
    private GoodsIssueDetail issueDetail;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    // Backward-compatibility getters/setters for IMEI code
    public String getCode() {
        return serialNumber;
    }

    public void setCode(String code) {
        this.serialNumber = code;
    }
}
