package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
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
public class GoodsIssueResponse {
    private Long id;
    private String issueCode;
    private String recipient;
    private Long createdById;
    private String createdByName;
    private Long confirmedById;
    private String confirmedByName;
    private ReceiptStatus status;
    private LocalDateTime issueDate;
    private LocalDateTime confirmedAt;
    private String note;
    private BigDecimal totalAmount;
    private int totalQuantity;

    @Builder.Default
    private List<ReceiptDetailResponse> details = new ArrayList<>();
}
