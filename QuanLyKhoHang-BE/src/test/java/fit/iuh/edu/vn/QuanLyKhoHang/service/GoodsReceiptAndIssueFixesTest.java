package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.GoodsIssueRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.GoodsReceiptResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ReceiptDetailRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.*;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GoodsReceiptAndIssueFixesTest {

    @Mock
    private GoodsReceiptRepository goodsReceiptRepository;
    @Mock
    private GoodsIssueRepository goodsIssueRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private SupplierRepository supplierRepository;
    @Mock
    private ProductSerialRepository productSerialRepository;
    @Mock
    private InventoryTransactionRepository inventoryTransactionRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private EmployeeRepository employeeRepository;
    @Mock
    private MonthlyClosingService monthlyClosingService;

    @InjectMocks
    private GoodsReceiptService goodsReceiptService;

    @InjectMocks
    private GoodsIssueService goodsIssueService;

    private Product phoneProduct;
    private Employee staffUser;
    private Employee managerUser;

    @BeforeEach
    void setUp() {
        phoneProduct = Product.builder()
                .id(10L)
                .productCode("PRD-IP16PM")
                .productName("iPhone 16 Pro Max")
                .trackingType(TrackingType.SERIAL)
                .stock(5)
                .unitPrice(new BigDecimal("30000000"))
                .active(true)
                .build();

        staffUser = Employee.builder()
                .id(2L)
                .fullName("Nhân viên kho")
                .email("nhanvien@techwms.vn")
                .role(Role.NHAN_VIEN_KHO)
                .active(true)
                .build();

        managerUser = Employee.builder()
                .id(1L)
                .fullName("Quản lý kho")
                .email("admin@techwms.vn")
                .role(Role.QUAN_LY_KHO)
                .active(true)
                .build();
    }

    @Test
    @DisplayName("1. Chặn nhân viên kho hoàn tất phiếu nhập chưa qua duyệt Bước 1 (CHO_DUYET)")
    void confirmReceipt_RejectsStaffWhenPendingStage1Approval() {
        GoodsReceiptDetail detail = GoodsReceiptDetail.builder()
                .id(100L)
                .product(phoneProduct)
                .quantity(1)
                .unitCost(phoneProduct.getUnitPrice())
                .lineTotal(phoneProduct.getUnitPrice())
                .serials(new ArrayList<>(List.of(
                        ProductSerial.builder().id(1L).product(phoneProduct).serialNumber("IMEI-001").status(ImeiStatus.PENDING_IN).build()
                )))
                .build();

        GoodsReceipt receipt = GoodsReceipt.builder()
                .id(50L)
                .receiptCode("PN-261123-0001")
                .status(ReceiptStatus.CHO_DUYET)
                .receiptDate(LocalDateTime.now())
                .details(new ArrayList<>(List.of(detail)))
                .build();

        when(goodsReceiptRepository.findByIdWithDetailsForUpdate(50L)).thenReturn(Optional.of(receipt));
        when(monthlyClosingService.isMonthClosed(anyInt(), anyInt())).thenReturn(false);

        assertThrows(BadRequestException.class, () -> goodsReceiptService.confirmReceipt(50L, staffUser));
        verify(productRepository, never()).increaseStock(anyLong(), anyInt());
    }

    @Test
    @DisplayName("2. Cho phép nhân viên kho hoàn tất phiếu CHO_NHAP_IMEI khi nạp đủ đúng số lượng Serial")
    void confirmReceipt_AllowsStaffWhenAwaitingImeiAndExactCount() {
        GoodsReceiptDetail detail = GoodsReceiptDetail.builder()
                .id(101L)
                .product(phoneProduct)
                .quantity(1)
                .unitCost(phoneProduct.getUnitPrice())
                .lineTotal(phoneProduct.getUnitPrice())
                .serials(new ArrayList<>(List.of(
                        ProductSerial.builder().id(2L).product(phoneProduct).serialNumber("IMEI-002").status(ImeiStatus.PENDING_IN).build()
                )))
                .build();

        GoodsReceipt receipt = GoodsReceipt.builder()
                .id(51L)
                .receiptCode("PN-261123-0002")
                .status(ReceiptStatus.CHO_NHAP_IMEI)
                .receiptDate(LocalDateTime.now())
                .details(new ArrayList<>(List.of(detail)))
                .build();

        when(goodsReceiptRepository.findByIdWithDetailsForUpdate(51L)).thenReturn(Optional.of(receipt));
        when(monthlyClosingService.isMonthClosed(anyInt(), anyInt())).thenReturn(false);
        when(goodsReceiptRepository.save(any(GoodsReceipt.class))).thenAnswer(inv -> inv.getArgument(0));

        GoodsReceiptResponse res = goodsReceiptService.confirmReceipt(51L, staffUser);

        assertEquals(ReceiptStatus.DA_DUYET, res.getStatus());
        verify(productRepository).increaseStock(10L, 1);
    }

    @Test
    @DisplayName("3. Chặn hoàn tất nhập kho khi nạp dư số lượng Serial/IMEI so với phiếu")
    void confirmReceipt_RejectsExcessSerials() {
        GoodsReceiptDetail detail = GoodsReceiptDetail.builder()
                .id(102L)
                .product(phoneProduct)
                .quantity(1)
                .unitCost(phoneProduct.getUnitPrice())
                .lineTotal(phoneProduct.getUnitPrice())
                .serials(new ArrayList<>(List.of(
                        ProductSerial.builder().id(3L).product(phoneProduct).serialNumber("IMEI-003").status(ImeiStatus.PENDING_IN).build(),
                        ProductSerial.builder().id(4L).product(phoneProduct).serialNumber("IMEI-004").status(ImeiStatus.PENDING_IN).build()
                )))
                .build();

        GoodsReceipt receipt = GoodsReceipt.builder()
                .id(52L)
                .receiptCode("PN-261123-0003")
                .status(ReceiptStatus.CHO_NHAP_IMEI)
                .receiptDate(LocalDateTime.now())
                .details(new ArrayList<>(List.of(detail)))
                .build();

        when(goodsReceiptRepository.findByIdWithDetailsForUpdate(52L)).thenReturn(Optional.of(receipt));
        when(monthlyClosingService.isMonthClosed(anyInt(), anyInt())).thenReturn(false);

        assertThrows(BadRequestException.class, () -> goodsReceiptService.confirmReceipt(52L, managerUser));
        verify(productRepository, never()).increaseStock(anyLong(), anyInt());
    }

    @Test
    @DisplayName("4. updateReceiptSerials gọi flush() ngay sau deleteAll() trước khi kiểm tra & nạp Serial mới")
    void updateReceiptSerials_FlushesDeleteBeforeInsertingNewSerials() {
        ProductSerial oldSerial = ProductSerial.builder()
                .id(5L)
                .product(phoneProduct)
                .serialNumber("IMEI-005")
                .status(ImeiStatus.PENDING_IN)
                .build();

        GoodsReceiptDetail detail = GoodsReceiptDetail.builder()
                .id(103L)
                .product(phoneProduct)
                .quantity(1)
                .unitCost(phoneProduct.getUnitPrice())
                .lineTotal(phoneProduct.getUnitPrice())
                .serials(new ArrayList<>(List.of(oldSerial)))
                .build();

        GoodsReceipt receipt = GoodsReceipt.builder()
                .id(53L)
                .receiptCode("PN-261123-0004")
                .status(ReceiptStatus.CHO_NHAP_IMEI)
                .receiptDate(LocalDateTime.now())
                .details(new ArrayList<>(List.of(detail)))
                .build();

        when(goodsReceiptRepository.findByIdWithDetailsForUpdate(53L)).thenReturn(Optional.of(receipt));
        when(monthlyClosingService.isMonthClosed(anyInt(), anyInt())).thenReturn(false);
        when(productSerialRepository.findBySerialNumber("IMEI-005")).thenReturn(Optional.empty());
        when(goodsReceiptRepository.save(any(GoodsReceipt.class))).thenAnswer(inv -> inv.getArgument(0));

        ReceiptDetailRequest reqItem = new ReceiptDetailRequest();
        reqItem.setProductId(10L);
        reqItem.setSku("PRD-IP16PM");
        reqItem.setQuantity(1);
        reqItem.setImeiSerials(List.of("IMEI-005"));

        goodsReceiptService.updateReceiptSerials(53L, List.of(reqItem));

        InOrder order = inOrder(productSerialRepository);
        order.verify(productSerialRepository).deleteAll(anyList());
        order.verify(productSerialRepository).flush();
        order.verify(productSerialRepository).findBySerialNumber("IMEI-005");
    }

    @Test
    @DisplayName("5. confirmIssue dùng atomic decreaseStockIfSufficient và báo lỗi nếu tồn kho không đủ")
    void confirmIssue_UsesAtomicStockDecrementAndThrowsWhenInsufficient() {
        GoodsIssueDetail detail = GoodsIssueDetail.builder()
                .id(200L)
                .product(phoneProduct)
                .quantity(2)
                .unitCost(phoneProduct.getUnitPrice())
                .lineTotal(phoneProduct.getUnitPrice().multiply(BigDecimal.valueOf(2)))
                .serials(new ArrayList<>())
                .build();

        GoodsIssue issue = GoodsIssue.builder()
                .id(60L)
                .issueCode("PX-261123-0001")
                .status(ReceiptStatus.CHO_DUYET)
                .issueDate(LocalDateTime.now())
                .details(new ArrayList<>(List.of(detail)))
                .build();

        when(goodsIssueRepository.findByIdWithDetailsForUpdate(60L)).thenReturn(Optional.of(issue));
        when(monthlyClosingService.isMonthClosed(anyInt(), anyInt())).thenReturn(false);
        when(productRepository.decreaseStockIfSufficient(10L, 2)).thenReturn(0);

        assertThrows(BadRequestException.class, () -> goodsIssueService.confirmIssue(60L, managerUser));
        verify(productRepository).decreaseStockIfSufficient(10L, 2);
        verify(goodsIssueRepository, never()).save(any());
    }

    @Test
    @DisplayName("6. createIssue chặn danh sách IMEI bị trùng lặp trong cùng một phiếu xuất")
    void createIssue_RejectsDuplicateImeisInRequest() {
        when(monthlyClosingService.isMonthClosed(anyInt(), anyInt())).thenReturn(false);
        when(goodsIssueRepository.countByDate(any(), any())).thenReturn(0L);
        when(goodsIssueRepository.existsByIssueCode(anyString())).thenReturn(false);
        when(productRepository.findById(10L)).thenReturn(Optional.of(phoneProduct));

        ReceiptDetailRequest item = new ReceiptDetailRequest();
        item.setProductId(10L);
        item.setQuantity(2);
        item.setImeiSerials(List.of("IMEI-DUP-01", "imei-dup-01"));

        GoodsIssueRequest req = GoodsIssueRequest.builder()
                .recipient("Viettel Post")
                .details(List.of(item))
                .build();

        assertThrows(BadRequestException.class, () -> goodsIssueService.createIssue(req, staffUser));
        verify(goodsIssueRepository, never()).save(any());
    }

    @Test
    @DisplayName("7. createIssue lưu GoodsIssue trước khi gán issueDetail vào ProductSerial để tránh TransientPropertyValueException")
    void createIssue_SavesIssueBeforeBindingSerials() {
        when(monthlyClosingService.isMonthClosed(anyInt(), anyInt())).thenReturn(false);
        when(goodsIssueRepository.countByDate(any(), any())).thenReturn(0L);
        when(goodsIssueRepository.existsByIssueCode(anyString())).thenReturn(false);
        when(productRepository.findById(10L)).thenReturn(Optional.of(phoneProduct));

        ProductSerial serial = ProductSerial.builder()
                .id(1L)
                .product(phoneProduct)
                .serialNumber("SN-IP16PM-001")
                .status(ImeiStatus.IN_STOCK)
                .build();
        when(productSerialRepository.findBySerialNumberInForUpdate(List.of("SN-IP16PM-001"))).thenReturn(List.of(serial));
        when(goodsIssueRepository.save(any(GoodsIssue.class))).thenAnswer(inv -> {
            GoodsIssue gi = inv.getArgument(0);
            gi.setId(99L);
            gi.getDetails().get(0).setId(999L);
            // Xác nhận tại thời điểm save(issue), serial vẫn chưa trỏ tới detail chưa lưu
            assertNull(serial.getIssueDetail());
            return gi;
        });

        ReceiptDetailRequest item = new ReceiptDetailRequest();
        item.setProductId(10L);
        item.setQuantity(1);
        item.setImeiSerials(List.of("SN-IP16PM-001"));

        GoodsIssueRequest req = GoodsIssueRequest.builder()
                .recipient("Viettel Post")
                .details(List.of(item))
                .build();

        var res = goodsIssueService.createIssue(req, staffUser);

        assertEquals(ImeiStatus.PENDING_OUT, serial.getStatus());
        assertNotNull(serial.getIssueDetail());
        assertEquals(999L, serial.getIssueDetail().getId());
        assertEquals(List.of("SN-IP16PM-001"), res.getDetails().get(0).getImeiSerials());

        InOrder order = inOrder(goodsIssueRepository, productSerialRepository);
        order.verify(goodsIssueRepository).save(any(GoodsIssue.class));
        order.verify(productSerialRepository).saveAll(anyList());
    }
}
