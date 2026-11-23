package fit.iuh.edu.vn.QuanLyKhoHang.service.copilot;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotChatRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotChatResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.SerialTraceResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.DashboardStatsDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Category;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Product;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.TransactionType;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import fit.iuh.edu.vn.QuanLyKhoHang.service.MonthLockService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ProductSerialService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ReportService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class WarehouseCopilotServiceTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private ProductSerialRepository productSerialRepository;
    @Mock
    private GoodsIssueRepository goodsIssueRepository;
    @Mock
    private GoodsIssueDetailRepository goodsIssueDetailRepository;
    @Mock
    private GoodsReceiptRepository goodsReceiptRepository;
    @Mock
    private GoodsReceiptDetailRepository goodsReceiptDetailRepository;
    @Mock
    private InventoryTransactionRepository inventoryTransactionRepository;
    @Mock
    private SupplierRepository supplierRepository;
    @Mock
    private ProductSerialService productSerialService;
    @Mock
    private ReportService reportService;
    @Mock
    private MonthLockService monthLockService;

    @InjectMocks
    private WarehouseCopilotService copilotService;

    private Product samplePhone;

    @BeforeEach
    void setUp() {
        Category cat = Category.builder().id(1L).categoryName("Điện thoại").build();
        samplePhone = Product.builder()
                .id(101L)
                .productCode("IP15PM-TITAN")
                .productName("iPhone 15 Pro Max 256GB Titan")
                .category(cat)
                .stock(14)
                .unit("Cái")
                .unitPrice(new BigDecimal("30000000"))
                .active(true)
                .build();
    }

    @Test
    @DisplayName("Nhiệm vụ 1.1: Hỏi tồn kho tức thì (Available vs Pending export)")
    void testInventoryQuery_WithAvailableAndPending() {
        when(productRepository.searchByKeywordWithCategory(anyString())).thenReturn(List.of(samplePhone));
        when(productRepository.findAllWithCategory()).thenReturn(List.of(samplePhone));
        when(goodsIssueDetailRepository.sumQuantityByProductIdAndIssueStatus(eq(101L), eq(ReceiptStatus.CHO_DUYET))).thenReturn(4);

        CopilotChatRequest req = CopilotChatRequest.builder()
                .message("Kho còn bao nhiêu cái iPhone 15 Pro Max màu titan?")
                .build();

        CopilotChatResponse res = copilotService.processChat(req);

        assertNotNull(res);
        assertEquals("INVENTORY_QUERY", res.getActionType());
        assertTrue(res.getReplyText().contains("14"));
        assertTrue(res.getReplyText().contains("10"));
        assertTrue(res.getReplyText().contains("4"));
        assertTrue(res.getSpokenText().contains("14 sản phẩm"));
        assertTrue(res.getSpokenText().contains("10 máy có sẵn"));
        assertTrue(res.getSpokenText().contains("4 máy đang trong trạng thái chờ xuất"));
    }

    @Test
    @DisplayName("Nhiệm vụ 1.2: Tra cứu vết Serial/IMEI chuyên sâu (ProductSerialService.getSerialTrace)")
    void testSerialTrace_DetailedProvenance() {
        SerialTraceResponse mockTrace = SerialTraceResponse.builder()
                .serialNumber("358912345678901")
                .productName("iPhone 15 Pro Max 256GB Titan")
                .productCode("IP15PM-TITAN")
                .supplierName("FPT Synnex")
                .receiptCode("PNK-20261110-01")
                .receiptDate(LocalDateTime.of(2026, 11, 10, 10, 0))
                .receiptConfirmedBy("Nguyễn Văn A")
                .status(ImeiStatus.IN_STOCK)
                .build();

        when(productSerialService.getSerialTrace("358912345678901")).thenReturn(mockTrace);

        CopilotChatRequest req = CopilotChatRequest.builder()
                .message("Kiểm tra máy có IMEI 358912345678901 xem lịch sử thế nào?")
                .build();

        CopilotChatResponse res = copilotService.processChat(req);

        assertNotNull(res);
        assertEquals("SERIAL_TRACE", res.getActionType());
        assertTrue(res.getReplyText().contains("FPT Synnex"));
        assertTrue(res.getReplyText().contains("PNK-20261110-01"));
        assertTrue(res.getReplyText().contains("Nguyễn Văn A"));
        assertTrue(res.getReplyText().contains("Hiện đang nằm trong kho sẵn sàng xuất"));
    }

    @Test
    @DisplayName("Nhiệm vụ 1.3: Báo cáo tổng hợp tình hình nhập xuất & chốt sổ kỳ kho")
    void testMonthlyReport_WithLockStatus() {
        DashboardStatsDTO mockStats = DashboardStatsDTO.builder()
                .monthImportTotal(new BigDecimal("1200000000"))
                .monthExportTotal(new BigDecimal("850000000"))
                .monthImportCount(12)
                .monthExportCount(8)
                .build();

        when(reportService.getDashboardStats()).thenReturn(mockStats);
        when(monthLockService.isMonthLocked(anyInt(), anyInt())).thenReturn(false);
        when(goodsIssueRepository.countByStatus(eq(ReceiptStatus.CHO_DUYET))).thenReturn(3L);

        CopilotChatRequest req = CopilotChatRequest.builder()
                .message("Tình hình nhập xuất tháng này thế nào? Đã chốt sổ chưa?")
                .build();

        CopilotChatResponse res = copilotService.processChat(req);

        assertNotNull(res);
        assertEquals("REPORT_SUMMARY", res.getActionType());
        assertTrue(res.getSpokenText().contains("1.2 tỷ VNĐ"));
        assertTrue(res.getSpokenText().contains("850 triệu VNĐ"));
        assertTrue(res.getSpokenText().contains("chưa khóa sổ"));
        assertTrue(res.getSpokenText().contains("3 phiếu xuất đang chờ duyệt"));
    }

    @Test
    @DisplayName("Nhiệm vụ 2.1: Phát hiện hàng dưới ngưỡng an toàn (Low Stock Alert <= 10)")
    void testLowStockAlert() {
        Product p1 = Product.builder().id(1L).productCode("LOGI-M3S").productName("Chuột Logitech Master 3S").stock(2).unit("Cái").active(true).build();
        Product p2 = Product.builder().id(2L).productCode("KB-KEYCHRON").productName("Bàn phím cơ Keychron").stock(4).unit("Cái").active(true).build();

        when(productRepository.findLowStockProducts(10)).thenReturn(List.of(p1, p2));

        CopilotChatRequest req = CopilotChatRequest.builder()
                .message("Những mặt hàng nào đang sắp hết?")
                .build();

        CopilotChatResponse res = copilotService.processChat(req);

        assertNotNull(res);
        assertEquals("LOW_STOCK_ALERT", res.getActionType());
        assertTrue(res.getReplyText().contains("Chuột Logitech Master 3S"));
        assertTrue(res.getReplyText().contains("Bàn phím cơ Keychron"));
        assertTrue(res.getReplyText().contains("phiếu nhập kho"));
    }

    @Test
    @DisplayName("Nhiệm vụ 2.2: Đề xuất số lượng đặt hàng kinh tế (Smart Reorder / EOQ)")
    void testSmartReorderEOQ() {
        Product p1 = Product.builder().id(1L).productCode("LOGI-M3S").productName("Chuột Logitech Master 3S").stock(2).unit("Cái").active(true).build();
        when(productRepository.searchByKeywordWithCategory(anyString())).thenReturn(List.of(p1));
        when(inventoryTransactionRepository.sumQuantityByProductAndTypeAndDateRange(eq(1L), eq(TransactionType.ISSUE), any(), any()))
                .thenReturn(150); // 150 cái trong 30 ngày => 5 cái/ngày

        CopilotChatRequest req = CopilotChatRequest.builder()
                .message("Gợi ý số lượng đặt hàng kinh tế cho Chuột Logitech")
                .build();

        CopilotChatResponse res = copilotService.processChat(req);

        assertNotNull(res);
        assertEquals("REORDER_SUGGESTION", res.getActionType());
        assertTrue(res.getReplyText().contains("xuất **5 Cái**") || res.getReplyText().contains("5 Cái"));
        assertTrue(res.getReplyText().contains("1 ngày tới"));
        assertTrue(res.getReplyText().contains("Đề xuất nhập thêm"));
    }

    @Test
    @DisplayName("Nhiệm vụ 3.1: Tự động điền dự thảo phiếu xuất (Drafting) với nút [Xem & Xác nhận duyệt]")
    void testDraftGoodsIssue() {
        Product charger = Product.builder().id(102L).productCode("SAC-20W").productName("Sạc 20W Apple").stock(25).unit("Cái").unitPrice(new BigDecimal("500000")).active(true).build();
        when(productRepository.searchByKeywordWithCategory(anyString())).thenReturn(List.of(samplePhone));
        when(productRepository.findAllWithCategory()).thenReturn(List.of(samplePhone, charger));

        CopilotChatRequest req = CopilotChatRequest.builder()
                .message("Tạo phiếu xuất cho khách Viettel Post gồm 5 máy iPhone 15 và 10 sạc 20W")
                .build();

        CopilotChatResponse res = copilotService.processChat(req);

        assertNotNull(res);
        assertEquals("DRAFT_GOODS_ISSUE", res.getActionType());
        assertTrue(res.getReplyText().contains("Viettel Post"));
        assertTrue(res.getReplyText().contains("[Xem & Xác nhận duyệt]"));
        assertTrue(res.getSpokenText().contains("Viettel Post"));
    }

    @Test
    @DisplayName("Nhiệm vụ 3.2: Kiểm tra xung đột quy trình (Khóa sổ kỳ kho chặn xuất hàng)")
    void testProcessConflictCheck() {
        when(monthLockService.isMonthLocked(anyInt(), eq(10))).thenReturn(true);

        CopilotChatRequest req = CopilotChatRequest.builder()
                .message("Tại sao tôi không xuất được đơn PXK-001 vào tháng 10?")
                .build();

        CopilotChatResponse res = copilotService.processChat(req);

        assertNotNull(res);
        assertEquals("PROCESS_CONFLICT", res.getActionType());
        assertTrue(res.getReplyText().contains("khóa sổ") || res.getReplyText().contains("Khóa sổ"));
        assertTrue(res.getReplyText().contains("chặn") || res.getReplyText().contains("Chặn"));
        assertTrue(res.getSpokenText().contains("Quản lý mở khóa kỳ kho"));
    }
}
