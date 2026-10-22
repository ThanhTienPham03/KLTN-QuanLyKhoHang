package fit.iuh.edu.vn.QuanLyKhoHang.dto.report;

import lombok.*;
import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardStatsDTO {
    private long totalProducts;
    private long lowStockCount;
    private long pendingApprovalCount;
    private long totalSuppliers;
    private long totalUsers;
    private BigDecimal monthImportTotal;
    private BigDecimal monthExportTotal;
    private long monthImportCount;
    private long monthExportCount;
}
