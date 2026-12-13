package fit.iuh.edu.vn.QuanLyKhoHang.dto.report;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccountingNxtReportDTO {
    private Integer year;
    private Integer month;
    private boolean periodLocked;
    private String closingCode;
    private LocalDateTime closedAt;
    private String closedByName;
    private String valuationMethod;
    private String valuationMethodLabel;
    private Integer importTicketsCount;
    private Integer exportTicketsCount;
    private Integer ticketsCount;
    private Integer totalOpeningQuantity;
    private BigDecimal totalOpeningValue;
    private Integer totalReceivedQuantity;
    private BigDecimal totalReceivedValue;
    private Integer totalIssuedQuantity;
    private BigDecimal totalIssuedValue;
    private Integer totalClosingQuantity;
    private BigDecimal totalClosingValue;
    private List<AccountingNxtRowDTO> rows;
}
