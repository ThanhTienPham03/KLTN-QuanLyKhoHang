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
public class GoodsReceiptResponse {
    private Long id;
    private String receiptCode;
    private Long supplierId;
    private String supplierName;
    private Long createdById;
    private String createdByName;
    private Long confirmedById;
    private String confirmedByName;
    private ReceiptStatus status;
    private LocalDateTime receiptDate;
    private LocalDateTime confirmedAt;
    private String note;
    private BigDecimal totalAmount;
    private int totalQuantity;

    @Builder.Default
    private List<ReceiptDetailResponse> details = new ArrayList<>();
}
