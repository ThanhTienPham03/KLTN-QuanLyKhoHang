package fit.iuh.edu.vn.QuanLyKhoHang.dto.report;

import java.math.BigDecimal;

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

    public DashboardStatsDTO() {}

    public DashboardStatsDTO(long totalProducts, long lowStockCount, long pendingApprovalCount, long totalSuppliers, long totalUsers, BigDecimal monthImportTotal, BigDecimal monthExportTotal, long monthImportCount, long monthExportCount) {
        this.totalProducts = totalProducts;
        this.lowStockCount = lowStockCount;
        this.pendingApprovalCount = pendingApprovalCount;
        this.totalSuppliers = totalSuppliers;
        this.totalUsers = totalUsers;
        this.monthImportTotal = monthImportTotal;
        this.monthExportTotal = monthExportTotal;
        this.monthImportCount = monthImportCount;
        this.monthExportCount = monthExportCount;
    }

    public long getTotalProducts() { return totalProducts; }
    public void setTotalProducts(long totalProducts) { this.totalProducts = totalProducts; }
    public long getLowStockCount() { return lowStockCount; }
    public void setLowStockCount(long lowStockCount) { this.lowStockCount = lowStockCount; }
    public long getPendingApprovalCount() { return pendingApprovalCount; }
    public void setPendingApprovalCount(long pendingApprovalCount) { this.pendingApprovalCount = pendingApprovalCount; }
    public long getTotalSuppliers() { return totalSuppliers; }
    public void setTotalSuppliers(long totalSuppliers) { this.totalSuppliers = totalSuppliers; }
    public long getTotalUsers() { return totalUsers; }
    public void setTotalUsers(long totalUsers) { this.totalUsers = totalUsers; }
    public BigDecimal getMonthImportTotal() { return monthImportTotal; }
    public void setMonthImportTotal(BigDecimal monthImportTotal) { this.monthImportTotal = monthImportTotal; }
    public BigDecimal getMonthExportTotal() { return monthExportTotal; }
    public void setMonthExportTotal(BigDecimal monthExportTotal) { this.monthExportTotal = monthExportTotal; }
    public long getMonthImportCount() { return monthImportCount; }
    public void setMonthImportCount(long monthImportCount) { this.monthImportCount = monthImportCount; }
    public long getMonthExportCount() { return monthExportCount; }
    public void setMonthExportCount(long monthExportCount) { this.monthExportCount = monthExportCount; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private long totalProducts;
        private long lowStockCount;
        private long pendingApprovalCount;
        private long totalSuppliers;
        private long totalUsers;
        private BigDecimal monthImportTotal;
        private BigDecimal monthExportTotal;
        private long monthImportCount;
        private long monthExportCount;

        public Builder totalProducts(long totalProducts) { this.totalProducts = totalProducts; return this; }
        public Builder lowStockCount(long lowStockCount) { this.lowStockCount = lowStockCount; return this; }
        public Builder pendingApprovalCount(long pendingApprovalCount) { this.pendingApprovalCount = pendingApprovalCount; return this; }
        public Builder totalSuppliers(long totalSuppliers) { this.totalSuppliers = totalSuppliers; return this; }
        public Builder totalUsers(long totalUsers) { this.totalUsers = totalUsers; return this; }
        public Builder monthImportTotal(BigDecimal monthImportTotal) { this.monthImportTotal = monthImportTotal; return this; }
        public Builder monthExportTotal(BigDecimal monthExportTotal) { this.monthExportTotal = monthExportTotal; return this; }
        public Builder monthImportCount(long monthImportCount) { this.monthImportCount = monthImportCount; return this; }
        public Builder monthExportCount(long monthExportCount) { this.monthExportCount = monthExportCount; return this; }

        public DashboardStatsDTO build() {
            return new DashboardStatsDTO(totalProducts, lowStockCount, pendingApprovalCount, totalSuppliers, totalUsers, monthImportTotal, monthExportTotal, monthImportCount, monthExportCount);
        }
    }
}
