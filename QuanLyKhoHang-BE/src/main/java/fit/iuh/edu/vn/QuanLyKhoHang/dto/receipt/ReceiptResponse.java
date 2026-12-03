package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReceiptResponse {
    private Long id;
    private String code;
    private ReceiptType type;
    private ReceiptStatus status;
    private Long supplierId;
    private String supplierName;
    private String recipient;
    private Long createdById;
    private String createdByName;
    private Long approvedById;
    private String approvedByName;
    private LocalDateTime approvedAt;
    private String note;
    private boolean monthLocked;
    private Integer totalQuantity;
    private BigDecimal totalAmount;

    @Builder.Default
    private List<ReceiptDetailResponse> details = new ArrayList<>();

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
