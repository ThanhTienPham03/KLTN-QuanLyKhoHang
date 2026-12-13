package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.BatchAddSerialRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.GoodsIssueRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ReceiptDetailRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.*;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SecurityAndBusinessFixesTest {

    @Mock private ProductSerialRepository productSerialRepository;
    @Mock private ProductRepository productRepository;
    @Mock private InventoryTransactionRepository inventoryTransactionRepository;
    @Mock private GoodsIssueRepository goodsIssueRepository;
    @Mock private MonthlyClosingRepository monthlyClosingRepository;
    @Mock private EmployeeRepository employeeRepository;
    @Mock private WarehouseEventPublisher eventPublisher;
    @Mock private MonthlyClosingService monthlyClosingServiceMock;
    @Mock private PasswordEncoder passwordEncoder;

    @Test
    @DisplayName("batchAddSerials chặn nạp vượt quá tồn kho hiện có và bỏ qua phần tử null")
    void batchAddSerials_RejectsExceedingCurrentStock() {
        ProductSerialService service = new ProductSerialService(
                productSerialRepository, productRepository, inventoryTransactionRepository);

        Product product = Product.builder()
                .id(1L)
                .productCode("SKU-1")
                .productName("Phone")
                .stock(2)
                .active(true)
                .build();

        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(productSerialRepository.existsBySerialNumber(anyString())).thenReturn(false);
        when(productSerialRepository.countByProductIdAndStatus(1L, ImeiStatus.IN_STOCK)).thenReturn(1L);

        BatchAddSerialRequest req = new BatchAddSerialRequest();
        req.setProductId(1L);
        req.setSerials(Arrays.asList(null, "SN-001", "SN-002"));

        assertThrows(BadRequestException.class, () -> service.batchAddSerials(req));
        verify(productSerialRepository, never()).saveAll(anyList());
    }

    @Test
    @DisplayName("confirmIssue từ chối khi Serial đã bị chuyển trạng thái hoặc thuộc phiếu khác")
    void confirmIssue_RejectsStaleOrReassignedSerial() {
        GoodsIssueService service = new GoodsIssueService(
                goodsIssueRepository, productRepository, productSerialRepository,
                inventoryTransactionRepository, monthlyClosingServiceMock, eventPublisher);

        Product phone = Product.builder()
                .id(10L).productCode("IP16").productName("iPhone 16")
                .trackingType(TrackingType.SERIAL).stock(5).active(true).build();
        Employee manager = Employee.builder().id(1L).role(Role.QUAN_LY_KHO).build();

        GoodsIssueDetail detail = GoodsIssueDetail.builder()
                .id(200L).product(phone).quantity(1)
                .unitCost(BigDecimal.TEN).lineTotal(BigDecimal.TEN).serials(new ArrayList<>()).build();
        ProductSerial stolenSerial = ProductSerial.builder()
                .id(5L).product(phone).serialNumber("SN-STOLEN")
                .status(ImeiStatus.EXPORTED)
                .issueDetail(GoodsIssueDetail.builder().id(999L).build())
                .build();
        detail.getSerials().add(stolenSerial);

        GoodsIssue issue = GoodsIssue.builder()
                .id(60L).issueCode("PX-261209-0001").status(ReceiptStatus.CHO_DUYET)
                .issueDate(LocalDateTime.now()).details(List.of(detail)).build();

        when(goodsIssueRepository.findByIdWithDetailsForUpdate(60L)).thenReturn(Optional.of(issue));
        when(monthlyClosingServiceMock.isMonthClosed(anyInt(), anyInt())).thenReturn(false);
        when(productRepository.decreaseStockIfSufficient(10L, 1)).thenReturn(1);

        assertThrows(BadRequestException.class, () -> service.confirmIssue(60L, manager));
        verify(goodsIssueRepository, never()).save(any());
    }

    @Test
    @DisplayName("createIssue tính tồn khả dụng sau khi trừ các phiếu CHO_DUYET đang giữ hàng")
    void createIssue_ChecksAvailableStockMinusPending() {
        GoodsIssueService service = new GoodsIssueService(
                goodsIssueRepository, productRepository, productSerialRepository,
                inventoryTransactionRepository, monthlyClosingServiceMock, eventPublisher);

        Product accessory = Product.builder()
                .id(20L).productCode("SAC-20W").productName("Sạc 20W")
                .trackingType(TrackingType.QUANTITY).stock(5).active(true).build();
        Employee staff = Employee.builder().id(2L).role(Role.NHAN_VIEN_KHO).build();

        when(monthlyClosingServiceMock.isMonthClosed(anyInt(), anyInt())).thenReturn(false);
        when(goodsIssueRepository.countByDate(any(), any())).thenReturn(0L);
        when(goodsIssueRepository.existsByIssueCode(anyString())).thenReturn(false);
        when(productRepository.findById(20L)).thenReturn(Optional.of(accessory));
        when(goodsIssueRepository.sumQuantityByProductIdAndIssueStatus(20L, ReceiptStatus.CHO_DUYET)).thenReturn(4);

        ReceiptDetailRequest item = new ReceiptDetailRequest();
        item.setProductId(20L);
        item.setQuantity(2);

        GoodsIssueRequest req = GoodsIssueRequest.builder()
                .recipient("Khách lẻ")
                .details(List.of(item))
                .build();

        assertThrows(BadRequestException.class, () -> service.createIssue(req, staff));
        verify(goodsIssueRepository, never()).save(any());
    }

    @Test
    @DisplayName("closeMonth bảo toàn tồn đầu kỳ khi chưa có kỳ chốt trước và chặn tháng không hợp lệ")
    void closeMonth_PreservesInitialStockAndValidatesMonth() {
        MonthlyClosingService service = new MonthlyClosingService(
                monthlyClosingRepository, productRepository, inventoryTransactionRepository,
                employeeRepository, eventPublisher);

        Employee manager = Employee.builder().id(1L).role(Role.QUAN_LY_KHO).build();
        assertThrows(BadRequestException.class, () -> service.closeMonth(2026, 13, null, manager));

        Product p = Product.builder()
                .id(1L).productCode("SKU-A").productName("Item A")
                .stock(7).unitPrice(BigDecimal.valueOf(1000)).build();

        when(monthlyClosingRepository.existsByClosingYearAndClosingMonth(2026, 12)).thenReturn(false);
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(monthlyClosingRepository.findByYearAndMonthWithDetails(2026, 11)).thenReturn(Optional.empty());
        when(productRepository.findAll()).thenReturn(List.of(p));
        when(inventoryTransactionRepository.sumQuantityGroupedByProductAndTypeAndDateRange(
                eq(TransactionType.RECEIPT), any(), any()))
                .thenReturn(List.<Object[]>of(new Object[]{1L, 2L}));
        when(inventoryTransactionRepository.sumQuantityGroupedByProductAndTypeAndDateRange(
                eq(TransactionType.ISSUE), any(), any()))
                .thenReturn(Collections.emptyList());
        when(monthlyClosingRepository.save(any(MonthlyClosing.class))).thenAnswer(inv -> inv.getArgument(0));

        MonthlyClosing closing = service.closeMonth(2026, 12, "Test", manager);
        assertEquals(1, closing.getDetails().size());
        MonthlyClosingDetail detail = closing.getDetails().get(0);
        assertEquals(5, detail.getOpeningQuantity());
        assertEquals(2, detail.getTotalReceived());
        assertEquals(7, detail.getClosingQuantity());
    }

    @Test
    @DisplayName("EmployeeService.toggleStatus chặn quản lý tự khóa tài khoản của chính mình")
    void toggleStatus_RejectsSelfDeactivation() {
        EmployeeService service = new EmployeeService(employeeRepository, passwordEncoder, eventPublisher);
        Employee admin = Employee.builder().id(1L).employeeCode("EMP001").fullName("Admin").active(true).build();
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(admin));

        assertThrows(BadRequestException.class, () -> service.toggleStatus(1L, admin));
        verify(employeeRepository, never()).save(any());
    }
}
