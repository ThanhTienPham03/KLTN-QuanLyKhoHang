package fit.iuh.edu.vn.QuanLyKhoHang.entity;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "imei_serials", indexes = {
        @Index(name = "idx_imei_code", columnList = "code", unique = true),
        @Index(name = "idx_imei_product_status", columnList = "product_id, status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@com.fasterxml.jackson.annotation.JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class ImeiSerial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private ImeiStatus status = ImeiStatus.PENDING_IN;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "import_detail_id")
    private ReceiptDetail importDetail;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "export_detail_id")
    private ReceiptDetail exportDetail;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
