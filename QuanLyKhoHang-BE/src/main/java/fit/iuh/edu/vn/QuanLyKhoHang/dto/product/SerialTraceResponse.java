package fit.iuh.edu.vn.QuanLyKhoHang.dto.product;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SerialTraceResponse {

    private Long serialId;
    private String serialNumber;
    private String barcode;
    private ImeiStatus status;
    private LocalDateTime createdAt;

    // --- Thông tin sản phẩm ---
    private Long productId;
    private String productCode;
    private String productName;
    private String categoryName;
    private BigDecimal unitPrice;

    // --- 100% Nguồn gốc Nhà Cung Cấp (Supplier Provenance) ---
    private Long supplierId;
    private String supplierCode;
    private String supplierName;
    private String supplierPhone;
    private String supplierEmail;
    private String supplierAddress;

    // --- Hồ sơ Phiếu Nhập Kho (Goods Receipt Origin) ---
    private Long receiptId;
    private String receiptCode;
    private LocalDateTime receiptDate;
    private String receiptCreatedBy;
    private String receiptConfirmedBy;
    private BigDecimal importUnitCost;
    private String receiptNote;

    // --- Hồ sơ Xuất Kho (Goods Issue - Nếu đã xuất) ---
    private Long issueId;
    private String issueCode;
    private LocalDateTime issueDate;
    private String recipient;
    private String issueCreatedBy;
    private String issueConfirmedBy;
    private String issueNote;

    // --- Dòng thời gian thẻ kho (Inventory Timeline) ---
    private List<TransactionItem> history;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TransactionItem {
        private String transactionType;
        private LocalDateTime transactionDate;
        private String employeeName;
        private String referenceCode;
        private Integer quantityChange;
    }
}
