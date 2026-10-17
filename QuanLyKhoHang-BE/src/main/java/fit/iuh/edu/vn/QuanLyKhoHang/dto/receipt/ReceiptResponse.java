package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class ReceiptResponse {
    private Long id;
    private String code;
    private ReceiptType type;
    private ReceiptStatus status;
    private Long supplierId;
    private String supplierName;
    private Long createdById;
    private String createdByName;
    private Long approvedById;
    private String approvedByName;
    private LocalDateTime approvedAt;
    private String note;
    private boolean monthLocked;
    private Integer totalQuantity;
    private BigDecimal totalAmount;
    private List<ReceiptDetailResponse> details = new ArrayList<>();
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public ReceiptResponse() {}

    public ReceiptResponse(Long id, String code, ReceiptType type, ReceiptStatus status, Long supplierId, String supplierName, Long createdById, String createdByName, Long approvedById, String approvedByName, LocalDateTime approvedAt, String note, boolean monthLocked, Integer totalQuantity, BigDecimal totalAmount, List<ReceiptDetailResponse> details, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.code = code;
        this.type = type;
        this.status = status;
        this.supplierId = supplierId;
        this.supplierName = supplierName;
        this.createdById = createdById;
        this.createdByName = createdByName;
        this.approvedById = approvedById;
        this.approvedByName = approvedByName;
        this.approvedAt = approvedAt;
        this.note = note;
        this.monthLocked = monthLocked;
        this.totalQuantity = totalQuantity;
        this.totalAmount = totalAmount;
        this.details = details != null ? details : new ArrayList<>();
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public ReceiptType getType() { return type; }
    public void setType(ReceiptType type) { this.type = type; }
    public ReceiptStatus getStatus() { return status; }
    public void setStatus(ReceiptStatus status) { this.status = status; }
    public Long getSupplierId() { return supplierId; }
    public void setSupplierId(Long supplierId) { this.supplierId = supplierId; }
    public String getSupplierName() { return supplierName; }
    public void setSupplierName(String supplierName) { this.supplierName = supplierName; }
    public Long getCreatedById() { return createdById; }
    public void setCreatedById(Long createdById) { this.createdById = createdById; }
    public String getCreatedByName() { return createdByName; }
    public void setCreatedByName(String createdByName) { this.createdByName = createdByName; }
    public Long getApprovedById() { return approvedById; }
    public void setApprovedById(Long approvedById) { this.approvedById = approvedById; }
    public String getApprovedByName() { return approvedByName; }
    public void setApprovedByName(String approvedByName) { this.approvedByName = approvedByName; }
    public LocalDateTime getApprovedAt() { return approvedAt; }
    public void setApprovedAt(LocalDateTime approvedAt) { this.approvedAt = approvedAt; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public boolean isMonthLocked() { return monthLocked; }
    public void setMonthLocked(boolean monthLocked) { this.monthLocked = monthLocked; }
    public Integer getTotalQuantity() { return totalQuantity; }
    public void setTotalQuantity(Integer totalQuantity) { this.totalQuantity = totalQuantity; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }
    public List<ReceiptDetailResponse> getDetails() { return details; }
    public void setDetails(List<ReceiptDetailResponse> details) { this.details = details; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long id;
        private String code;
        private ReceiptType type;
        private ReceiptStatus status;
        private Long supplierId;
        private String supplierName;
        private Long createdById;
        private String createdByName;
        private Long approvedById;
        private String approvedByName;
        private LocalDateTime approvedAt;
        private String note;
        private boolean monthLocked;
        private Integer totalQuantity;
        private BigDecimal totalAmount;
        private List<ReceiptDetailResponse> details = new ArrayList<>();
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        public Builder id(Long id) { this.id = id; return this; }
        public Builder code(String code) { this.code = code; return this; }
        public Builder type(ReceiptType type) { this.type = type; return this; }
        public Builder status(ReceiptStatus status) { this.status = status; return this; }
        public Builder supplierId(Long supplierId) { this.supplierId = supplierId; return this; }
        public Builder supplierName(String supplierName) { this.supplierName = supplierName; return this; }
        public Builder createdById(Long createdById) { this.createdById = createdById; return this; }
        public Builder createdByName(String createdByName) { this.createdByName = createdByName; return this; }
        public Builder approvedById(Long approvedById) { this.approvedById = approvedById; return this; }
        public Builder approvedByName(String approvedByName) { this.approvedByName = approvedByName; return this; }
        public Builder approvedAt(LocalDateTime approvedAt) { this.approvedAt = approvedAt; return this; }
        public Builder note(String note) { this.note = note; return this; }
        public Builder monthLocked(boolean monthLocked) { this.monthLocked = monthLocked; return this; }
        public Builder totalQuantity(Integer totalQuantity) { this.totalQuantity = totalQuantity; return this; }
        public Builder totalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; return this; }
        public Builder details(List<ReceiptDetailResponse> details) { this.details = details; return this; }
        public Builder createdAt(LocalDateTime createdAt) { this.createdAt = createdAt; return this; }
        public Builder updatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; return this; }

        public ReceiptResponse build() {
            return new ReceiptResponse(id, code, type, status, supplierId, supplierName, createdById, createdByName, approvedById, approvedByName, approvedAt, note, monthLocked, totalQuantity, totalAmount, details, createdAt, updatedAt);
        }
    }
}
