package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.controller.AuditLogController;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.audit.AuditLogResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.LoginRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.LoginResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.InventoryTransaction;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Product;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.SystemAuditLog;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.Role;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.TransactionType;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.SystemAuditLogRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.security.JwtUtils;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LoginAuditLogTest {

    @Mock
    private SystemAuditLogRepository systemAuditLogRepository;
    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private JwtUtils jwtUtils;
    @Mock
    private InventoryTransactionService inventoryTransactionService;

    @Test
    @DisplayName("SystemAuditLogService.recordLogin lưu đầy đủ hành động DANG_NHAP, kênh thiết bị và IP")
    void recordLogin_savesAuthLog() {
        SystemAuditLogService service = new SystemAuditLogService(systemAuditLogRepository);
        Employee emp = Employee.builder()
                .id(1L)
                .employeeCode("QL001")
                .fullName("Nguyễn Quản Lý")
                .email("manager@techwms.vn")
                .role(Role.QUAN_LY_KHO)
                .active(true)
                .build();

        service.recordLogin(emp, "192.168.1.50", "Mozilla/5.0 Chrome/130.0");

        ArgumentCaptor<SystemAuditLog> captor = ArgumentCaptor.forClass(SystemAuditLog.class);
        verify(systemAuditLogRepository).save(captor.capture());
        SystemAuditLog saved = captor.getValue();

        assertEquals("DANG_NHAP", saved.getAction());
        assertEquals("AUTH", saved.getEntityType());
        assertEquals("192.168.1.50", saved.getIpAddress());
        assertEquals(emp, saved.getEmployee());
        assertTrue(saved.getDescription().contains("Quản lý kho"));
        assertTrue(saved.getDescription().contains("Trình duyệt Web"));
        assertNotNull(saved.getCreatedAt());
    }

    @Test
    @DisplayName("AuthService.login ghi nhận nhật ký đăng nhập khi xác thực thành công")
    void authServiceLogin_recordsLoginLog() {
        SystemAuditLogService auditService = mock(SystemAuditLogService.class);
        AuthService authService = new AuthService(authenticationManager, jwtUtils, auditService);

        Employee emp = Employee.builder()
                .id(2L)
                .employeeCode("NV001")
                .fullName("Trần Thủ Kho")
                .email("staff@techwms.vn")
                .role(Role.NHAN_VIEN_KHO)
                .active(true)
                .build();

        Authentication auth = mock(Authentication.class);
        when(auth.getPrincipal()).thenReturn(emp);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(auth);
        when(jwtUtils.generateToken(emp)).thenReturn("jwt-token-123");

        LoginRequest req = new LoginRequest();
        req.setUsername("NV001");
        req.setPassword("secret");

        LoginResponse resp = authService.login(req, "127.0.0.1", "Expo/54 okhttp/4.12");

        assertEquals("jwt-token-123", resp.getToken());
        verify(auditService).recordLogin(emp, "127.0.0.1", "Expo/54 okhttp/4.12");
    }

    @Test
    @DisplayName("AuthService.login không ghi nhận nhật ký khi tài khoản bị khóa")
    void authServiceLogin_disabledUser_doesNotRecordLogin() {
        SystemAuditLogService auditService = mock(SystemAuditLogService.class);
        AuthService authService = new AuthService(authenticationManager, jwtUtils, auditService);

        Employee emp = Employee.builder()
                .id(3L)
                .employeeCode("NV002")
                .fullName("Nhân Viên Khóa")
                .email("locked@techwms.vn")
                .role(Role.NHAN_VIEN_KHO)
                .active(false)
                .build();

        Authentication auth = mock(Authentication.class);
        when(auth.getPrincipal()).thenReturn(emp);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(auth);

        LoginRequest req = new LoginRequest();
        req.setUsername("NV002");
        req.setPassword("secret");

        assertThrows(BadRequestException.class, () -> authService.login(req, "127.0.0.1", "Mozilla/5.0"));
        verifyNoInteractions(auditService);
    }

    @Test
    @DisplayName("AuditLogController gộp log đăng nhập và log biến động kho theo thứ tự mới nhất")
    void auditLogController_mergesLoginAndInventoryLogsSortedDesc() {
        SystemAuditLogService auditService = mock(SystemAuditLogService.class);
        AuditLogController controller = new AuditLogController(inventoryTransactionService, auditService);

        Employee emp = Employee.builder()
                .id(1L)
                .employeeCode("QL001")
                .fullName("Nguyễn Quản Lý")
                .email("manager@techwms.vn")
                .role(Role.QUAN_LY_KHO)
                .active(true)
                .build();

        Product prod = Product.builder()
                .id(10L)
                .productCode("IP15PM")
                .productName("iPhone 15 Pro Max")
                .build();

        LocalDateTime olderTime = LocalDateTime.of(2026, 12, 3, 18, 0);
        LocalDateTime newerLoginTime = LocalDateTime.of(2026, 12, 3, 19, 15);

        InventoryTransaction invTrans = InventoryTransaction.builder()
                .id(100L)
                .product(prod)
                .employee(emp)
                .transactionType(TransactionType.RECEIPT)
                .quantityChange(5)
                .transactionDate(olderTime)
                .referenceCode("PN-001")
                .build();

        SystemAuditLog loginLog = SystemAuditLog.builder()
                .id(1L)
                .employee(emp)
                .action("DANG_NHAP")
                .entityType("AUTH")
                .description("Đăng nhập hệ thống thành công (Quản lý kho) • Thiết bị: Trình duyệt Web")
                .ipAddress("127.0.0.1")
                .createdAt(newerLoginTime)
                .build();

        when(inventoryTransactionService.getAllTransactions()).thenReturn(List.of(invTrans));
        when(auditService.getAllLogs()).thenReturn(List.of(loginLog));

        ResponseEntity<ApiResponse<List<AuditLogResponse>>> response = controller.getAllAuditLogs();
        assertNotNull(response.getBody());
        List<AuditLogResponse> logs = response.getBody().getData();

        assertEquals(2, logs.size());
        assertEquals("DANG_NHAP", logs.get(0).getAction());
        assertEquals("AUTH", logs.get(0).getEntityType());
        assertEquals("127.0.0.1", logs.get(0).getIpAddress());
        assertEquals("NHAP_KHO", logs.get(1).getAction());
    }
}
