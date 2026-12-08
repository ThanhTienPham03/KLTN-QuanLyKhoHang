package fit.iuh.edu.vn.QuanLyKhoHang.dto.websocket;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * Payload sự kiện real-time phát qua WebSocket khi dữ liệu nghiệp vụ thay đổi.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WarehouseEventPayload {
    /** Loại sự kiện: RECEIPT_CREATED, RECEIPT_STAGE1_APPROVED, RECEIPT_IMEIS_UPDATED, RECEIPT_COMPLETED, RECEIPT_CANCELLED, ISSUE_CREATED, ISSUE_APPROVED, ISSUE_CANCELLED, PRODUCT_CHANGED, SUPPLIER_CHANGED, CATEGORY_CHANGED, STAFF_CHANGED, MONTH_LOCKED, MONTH_UNLOCKED, AUDIT_LOG_UPDATED */
    private String eventType;
    /** Nhóm thực thể: RECEIPT, ISSUE, PRODUCT, SUPPLIER, CATEGORY, STAFF, MONTH_LOCK, AUDIT_LOG */
    private String entityType;
    /** ID bản ghi liên quan (nếu có) */
    private Long entityId;
    /** Mã chứng từ hoặc mã đối tượng (vd: PN-261206-0001, PX-261206-0002, PRD-IP16PM) */
    private String referenceCode;
    /** Trạng thái mới (nếu có) */
    private String status;
    /** Thông điệp mô tả sự kiện hiển thị trên UI */
    private String message;
    /** Tên người thực hiện thao tác */
    private String actorName;
    /** Username/Code người thực hiện */
    private String actorUsername;
    /** Thời điểm phát sự kiện (ISO-8601 UTC) */
    private Instant timestamp;
}
