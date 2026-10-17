package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.ArrayList;
import java.util.List;

public class ReceiptRequest {
    @NotNull(message = "Loại phiếu không được để trống")
    private ReceiptType type;

    private Long supplierId;

    private String note;

    @NotEmpty(message = "Danh sách sản phẩm không được để trống")
    @Valid
    private List<ReceiptDetailRequest> details = new ArrayList<>();

    public ReceiptRequest() {}

    public ReceiptRequest(ReceiptType type, Long supplierId, String note, List<ReceiptDetailRequest> details) {
        this.type = type;
        this.supplierId = supplierId;
        this.note = note;
        this.details = details != null ? details : new ArrayList<>();
    }

    public ReceiptType getType() { return type; }
    public void setType(ReceiptType type) { this.type = type; }
    public Long getSupplierId() { return supplierId; }
    public void setSupplierId(Long supplierId) { this.supplierId = supplierId; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public List<ReceiptDetailRequest> getDetails() { return details; }
    public void setDetails(List<ReceiptDetailRequest> details) { this.details = details; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private ReceiptType type;
        private Long supplierId;
        private String note;
        private List<ReceiptDetailRequest> details = new ArrayList<>();

        public Builder type(ReceiptType type) { this.type = type; return this; }
        public Builder supplierId(Long supplierId) { this.supplierId = supplierId; return this; }
        public Builder note(String note) { this.note = note; return this; }
        public Builder details(List<ReceiptDetailRequest> details) { this.details = details; return this; }

        public ReceiptRequest build() {
            return new ReceiptRequest(type, supplierId, note, details);
        }
    }
}
