package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.AccountingNxtReportDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.AccountingNxtRowDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ClosingStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.Role;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.TrackingType;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryValuationServiceTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private GoodsReceiptRepository goodsReceiptRepository;
    @Mock
    private GoodsIssueRepository goodsIssueRepository;
    @Mock
    private GoodsReceiptDetailRepository goodsReceiptDetailRepository;
    @Mock
    private GoodsIssueDetailRepository goodsIssueDetailRepository;
    @Mock
    private MonthlyClosingRepository monthlyClosingRepository;
    @Mock
    private EmployeeRepository employeeRepository;
    @Mock
    private WarehouseEventPublisher eventPublisher;

    @InjectMocks
    private InventoryValuationService inventoryValuationService;

    private Product phone;
    private Category phoneCat;

    @BeforeEach
    void setUp() {
        phoneCat = Category.builder()
                .id(1L)
                .categoryCode("CAT-PHONE")
                .categoryName("Điện thoại")
                .build();

        phone = Product.builder()
                .id(10L)
                .productCode("PRD-IP16PM")
                .productName("iPhone 16 Pro Max")
                .category(phoneCat)
                .trackingType(TrackingType.SERIAL)
                .unitPrice(new BigDecimal("30000000.00"))
                .stock(7)
                .active(true)
                .build();
    }

    @Test
    @DisplayName("1. Tính đúng đơn giá xuất bình quân gia quyền khi nhập nhiều lô khác giá")
    void calculateAccountingNxt_WeightedAverageAcrossDifferentImportPrices() {
        // Giả sử tồn đầu = 2 cái @ 30.000.000 = 60.000.000
        // Trong tháng 12/2026 nhập 8 cái @ 35.000.000 = 280.000.000 -> Bình quân = 340.000.000 / 10 = 34.000.000
        // Xuất 3 cái -> Giá trị xuất = 102.000.000; Tồn cuối = 7 cái = 238.000.000
        when(goodsReceiptRepository.countByStatusAndDateRange(eq(ReceiptStatus.DA_DUYET), any(), any())).thenReturn(1L);
        when(goodsIssueRepository.countByStatusAndDateRange(eq(ReceiptStatus.DA_DUYET), any(), any())).thenReturn(1L);
        when(monthlyClosingRepository.findByYearAndMonthWithDetails(2026, 12)).thenReturn(Optional.empty());
        when(monthlyClosingRepository.findAllWithClosedBy()).thenReturn(Collections.emptyList());
        when(productRepository.findAllWithCategory()).thenReturn(List.of(phone));

        when(goodsReceiptDetailRepository.sumApprovedQuantityGroupedByProduct(ReceiptStatus.DA_DUYET))
                .thenReturn(List.<Object[]>of(new Object[]{10L, 8L}));
        when(goodsIssueDetailRepository.sumApprovedQuantityGroupedByProduct(ReceiptStatus.DA_DUYET))
                .thenReturn(List.<Object[]>of(new Object[]{10L, 3L}));

        LocalDateTime txTime = LocalDateTime.of(2026, 12, 10, 10, 0);
        when(goodsReceiptDetailRepository.findEarliestApprovedReceiptDate(ReceiptStatus.DA_DUYET)).thenReturn(txTime);
        when(goodsIssueDetailRepository.findEarliestApprovedIssueDate(ReceiptStatus.DA_DUYET)).thenReturn(txTime);

        when(goodsReceiptDetailRepository.findApprovedReceiptLinesInDateRange(eq(ReceiptStatus.DA_DUYET), any(), any()))
                .thenReturn(List.<Object[]>of(
                        new Object[]{10L, txTime, 8, new BigDecimal("280000000.00")}
                ));
        when(goodsIssueDetailRepository.findApprovedIssueLinesInDateRange(eq(ReceiptStatus.DA_DUYET), any(), any()))
                .thenReturn(List.<Object[]>of(
                        new Object[]{10L, txTime.plusDays(1), 3}
                ));

        AccountingNxtReportDTO report = inventoryValuationService.calculateAccountingNxt(2026, 12, true);

        assertEquals(1, report.getRows().size());
        AccountingNxtRowDTO row = report.getRows().get(0);
        assertEquals(2, row.getOpeningQuantity());
        assertEquals(0, new BigDecimal("60000000.00").compareTo(row.getOpeningValue()));
        assertEquals(8, row.getReceivedQuantity());
        assertEquals(0, new BigDecimal("280000000.00").compareTo(row.getReceivedValue()));
        assertEquals(3, row.getIssuedQuantity());
        assertEquals(0, new BigDecimal("34000000.00").compareTo(row.getIssuedUnitCost()));
        assertEquals(0, new BigDecimal("102000000.00").compareTo(row.getIssuedValue()));
        assertEquals(7, row.getClosingQuantity());
        assertEquals(0, new BigDecimal("238000000.00").compareTo(row.getClosingValue()));
    }

    @Test
    @DisplayName("2. Kết chuyển tồn đầu kỳ từ tháng trước đã chốt sổ và bảo toàn phương trình kế toán khi chia lẻ")
    void calculateAccountingNxt_CarriesFromPriorLockedMonthAndPreservesAccountingEquation() {
        phone.setStock(2);
        // Tháng 11/2026 đã chốt sổ: tồn cuối = 1 cái, giá trị = 100.00
        MonthlyClosing prevClosing = MonthlyClosing.builder()
                .id(1L)
                .closingYear(2026)
                .closingMonth(11)
                .closingCode("CLOSING-202611")
                .status(ClosingStatus.CLOSED)
                .details(List.of(
                        MonthlyClosingDetail.builder()
                                .product(phone)
                                .closingQuantity(1)
                                .closingValue(new BigDecimal("100.00"))
                                .build()
                ))
                .build();

        when(goodsReceiptRepository.countByStatusAndDateRange(eq(ReceiptStatus.DA_DUYET), any(), any())).thenReturn(1L);
        when(goodsIssueRepository.countByStatusAndDateRange(eq(ReceiptStatus.DA_DUYET), any(), any())).thenReturn(1L);
        when(monthlyClosingRepository.findByYearAndMonthWithDetails(2026, 12)).thenReturn(Optional.empty());
        when(monthlyClosingRepository.findAllWithClosedBy()).thenReturn(List.of(prevClosing));
        when(monthlyClosingRepository.findByYearAndMonthWithDetails(2026, 11)).thenReturn(Optional.of(prevClosing));
        when(productRepository.findAllWithCategory()).thenReturn(List.of(phone));

        // Tháng 12 nhập 2 cái tổng 202.00 -> tổng 3 cái = 302.00 -> ĐG BQ = 100.67
        LocalDateTime decTime = LocalDateTime.of(2026, 12, 5, 9, 0);
        when(goodsReceiptDetailRepository.findEarliestApprovedReceiptDate(ReceiptStatus.DA_DUYET)).thenReturn(decTime);
        when(goodsIssueDetailRepository.findEarliestApprovedIssueDate(ReceiptStatus.DA_DUYET)).thenReturn(decTime);
        when(goodsReceiptDetailRepository.findApprovedReceiptLinesInDateRange(eq(ReceiptStatus.DA_DUYET), any(), any()))
                .thenReturn(List.<Object[]>of(
                        new Object[]{10L, decTime, 2, new BigDecimal("202.00")}
                ));
        when(goodsIssueDetailRepository.findApprovedIssueLinesInDateRange(eq(ReceiptStatus.DA_DUYET), any(), any()))
                .thenReturn(List.<Object[]>of(
                        new Object[]{10L, decTime.plusDays(2), 1}
                ));

        AccountingNxtReportDTO report = inventoryValuationService.calculateAccountingNxt(2026, 12, true);
        AccountingNxtRowDTO row = report.getRows().get(0);

        assertEquals(1, row.getOpeningQuantity());
        assertEquals(0, new BigDecimal("100.00").compareTo(row.getOpeningValue()));
        assertEquals(0, new BigDecimal("100.67").compareTo(row.getIssuedUnitCost()));
        assertEquals(0, new BigDecimal("100.67").compareTo(row.getIssuedValue()));
        assertEquals(2, row.getClosingQuantity());
        // 100.00 + 202.00 - 100.67 = 201.33
        assertEquals(0, new BigDecimal("201.33").compareTo(row.getClosingValue()));
        assertEquals(
                0,
                row.getOpeningValue().add(row.getReceivedValue()).subtract(row.getIssuedValue())
                        .compareTo(row.getClosingValue())
        );
    }

    @Test
    @DisplayName("3. Xuất hết tồn kho thì giá trị tồn cuối bằng 0 và không bị lệch làm tròn")
    void calculateAccountingNxt_FullDepletionSetsClosingValueToZero() {
        phone.setStock(0);
        when(monthlyClosingRepository.findByYearAndMonthWithDetails(2026, 12)).thenReturn(Optional.empty());
        when(monthlyClosingRepository.findAllWithClosedBy()).thenReturn(Collections.emptyList());
        when(productRepository.findAllWithCategory()).thenReturn(List.of(phone));

        when(goodsReceiptDetailRepository.sumApprovedQuantityGroupedByProduct(ReceiptStatus.DA_DUYET))
                .thenReturn(List.<Object[]>of(new Object[]{10L, 3L}));
        when(goodsIssueDetailRepository.sumApprovedQuantityGroupedByProduct(ReceiptStatus.DA_DUYET))
                .thenReturn(List.<Object[]>of(new Object[]{10L, 3L}));

        LocalDateTime decTime = LocalDateTime.of(2026, 12, 2, 14, 0);
        when(goodsReceiptDetailRepository.findEarliestApprovedReceiptDate(ReceiptStatus.DA_DUYET)).thenReturn(decTime);
        when(goodsIssueDetailRepository.findEarliestApprovedIssueDate(ReceiptStatus.DA_DUYET)).thenReturn(decTime);

        when(goodsReceiptDetailRepository.findApprovedReceiptLinesInDateRange(eq(ReceiptStatus.DA_DUYET), any(), any()))
                .thenReturn(List.<Object[]>of(
                        new Object[]{10L, decTime, 3, new BigDecimal("100.00")}
                ));
        when(goodsIssueDetailRepository.findApprovedIssueLinesInDateRange(eq(ReceiptStatus.DA_DUYET), any(), any()))
                .thenReturn(List.<Object[]>of(
                        new Object[]{10L, decTime.plusHours(3), 3}
                ));

        AccountingNxtReportDTO report = inventoryValuationService.calculateAccountingNxt(2026, 12, true);
        AccountingNxtRowDTO row = report.getRows().get(0);

        assertEquals(0, row.getClosingQuantity());
        assertEquals(0, BigDecimal.ZERO.compareTo(row.getClosingValue()));
        assertEquals(0, new BigDecimal("100.00").compareTo(row.getIssuedValue()));
        assertEquals(0, new BigDecimal("33.33").compareTo(row.getIssuedUnitCost()));
    }

    @Test
    @DisplayName("4. Chốt sổ tháng lưu đầy đủ snapshot giá xuất bình quân vào MonthlyClosingDetail")
    void monthlyClosingService_SavesWeightedAverageFields() {
        InventoryValuationService valuationMock = mock(InventoryValuationService.class);
        MonthlyClosingService closingService = new MonthlyClosingService(
                monthlyClosingRepository,
                productRepository,
                employeeRepository,
                eventPublisher,
                valuationMock
        );

        Employee manager = Employee.builder().id(1L).fullName("Admin").role(Role.QUAN_LY_KHO).build();
        when(monthlyClosingRepository.existsByClosingYearAndClosingMonth(2026, 12)).thenReturn(false);
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(productRepository.findAll()).thenReturn(List.of(phone));

        AccountingNxtReportDTO computed = AccountingNxtReportDTO.builder()
                .year(2026)
                .month(12)
                .rows(List.of(AccountingNxtRowDTO.builder()
                        .productId(10L)
                        .openingQuantity(2)
                        .openingValue(new BigDecimal("60000000.00"))
                        .receivedQuantity(8)
                        .receivedValue(new BigDecimal("280000000.00"))
                        .issuedQuantity(3)
                        .issuedUnitCost(new BigDecimal("34000000.00"))
                        .issuedValue(new BigDecimal("102000000.00"))
                        .closingQuantity(7)
                        .closingValue(new BigDecimal("238000000.00"))
                        .build()))
                .build();
        when(valuationMock.calculateAccountingNxt(2026, 12, false)).thenReturn(computed);
        when(monthlyClosingRepository.save(any(MonthlyClosing.class))).thenAnswer(inv -> {
            MonthlyClosing c = inv.getArgument(0);
            c.setId(99L);
            return c;
        });

        closingService.closeMonth(2026, 12, "Chốt cuối năm", manager);

        ArgumentCaptor<MonthlyClosing> captor = ArgumentCaptor.forClass(MonthlyClosing.class);
        verify(monthlyClosingRepository).save(captor.capture());
        MonthlyClosingDetail savedDetail = captor.getValue().getDetails().get(0);

        assertEquals(0, new BigDecimal("60000000.00").compareTo(savedDetail.getOpeningValue()));
        assertEquals(0, new BigDecimal("280000000.00").compareTo(savedDetail.getReceivedValue()));
        assertEquals(0, new BigDecimal("34000000.00").compareTo(savedDetail.getIssuedUnitCost()));
        assertEquals(0, new BigDecimal("102000000.00").compareTo(savedDetail.getIssuedValue()));
        assertEquals(0, new BigDecimal("238000000.00").compareTo(savedDetail.getClosingValue()));
    }
}
