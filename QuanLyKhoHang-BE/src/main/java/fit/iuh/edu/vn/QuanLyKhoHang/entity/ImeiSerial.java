package fit.iuh.edu.vn.QuanLyKhoHang.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "imei_serials", indexes = {
        @Index(name = "idx_imei_code", columnList = "code"),
        @Index(name = "idx_imei_status", columnList = "status")
})
public class ImeiSerial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receipt_detail_id", nullable = false)
    private ReceiptDetail receiptDetail;

    @Column(nullable = false, length = 50)
    private String code;

    @Column(nullable = false, length = 20)
    private String status = "PENDING";

    @Column(updatable = false)
    private LocalDateTime createdAt;

    public ImeiSerial() {}

    public ImeiSerial(Long id, ReceiptDetail receiptDetail, String code, String status, LocalDateTime createdAt) {
        this.id = id;
        this.receiptDetail = receiptDetail;
        this.code = code;
        this.status = status != null ? status : "PENDING";
        this.createdAt = createdAt;
    }

    @PrePersist
    protected void onCreate() { createdAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public ReceiptDetail getReceiptDetail() { return receiptDetail; }
    public void setReceiptDetail(ReceiptDetail receiptDetail) { this.receiptDetail = receiptDetail; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long id;
        private ReceiptDetail receiptDetail;
        private String code;
        private String status = "PENDING";
        private LocalDateTime createdAt;

        public Builder id(Long id) { this.id = id; return this; }
        public Builder receiptDetail(ReceiptDetail receiptDetail) { this.receiptDetail = receiptDetail; return this; }
        public Builder code(String code) { this.code = code; return this; }
        public Builder status(String status) { this.status = status; return this; }
        public Builder createdAt(LocalDateTime createdAt) { this.createdAt = createdAt; return this; }

        public ImeiSerial build() {
            return new ImeiSerial(id, receiptDetail, code, status, createdAt);
        }
    }
}
