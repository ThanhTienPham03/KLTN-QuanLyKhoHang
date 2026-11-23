package fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CopilotDraftGoodsIssue {
    private String receiptCode;
    private String recipient;
    private String note;
    private String warehouseLocation;
    private List<DraftItem> items;
    private BigDecimal estimatedTotal;
    private boolean allItemsAvailable;
    private String conflictReason;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DraftItem {
        private Long productId;
        private String sku;
        private String productName;
        private String categoryName;
        private int requestedQty;
        private int availableStock;
        private BigDecimal unitPrice;
        private BigDecimal totalPrice;
        private boolean isAvailable;
    }
}
