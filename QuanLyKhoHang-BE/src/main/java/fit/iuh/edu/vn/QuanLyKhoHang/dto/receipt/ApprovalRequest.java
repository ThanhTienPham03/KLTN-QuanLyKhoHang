package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

public class ApprovalRequest {
    private String note;

    public ApprovalRequest() {}

    public ApprovalRequest(String note) {
        this.note = note;
    }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private String note;

        public Builder note(String note) { this.note = note; return this; }

        public ApprovalRequest build() {
            return new ApprovalRequest(note);
        }
    }
}
