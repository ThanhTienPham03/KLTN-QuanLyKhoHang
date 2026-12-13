package fit.iuh.edu.vn.QuanLyKhoHang.security;

import fit.iuh.edu.vn.QuanLyKhoHang.controller.AuthController;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.LoginRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.LoginResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.Role;
import fit.iuh.edu.vn.QuanLyKhoHang.service.AuthService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.EmployeeService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetailsService;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JwtCookieAuthTest {

    @Mock
    private AuthService authService;
    @Mock
    private EmployeeService employeeService;
    @Mock
    private JwtUtils jwtUtils;
    @Mock
    private UserDetailsService userDetailsService;
    @Mock
    private FilterChain filterChain;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("AuthController.login thiết lập HttpOnly Cookie chứa JWT và AuthController.logout xóa Cookie")
    void loginSetsHttpOnlyCookieAndLogoutClearsIt() {
        when(jwtUtils.getJwtExpirationMs()).thenReturn(86400000L);
        AuthController controller = new AuthController(authService, employeeService, jwtUtils);

        LoginRequest req = LoginRequest.builder()
                .username("admin")
                .password("123456")
                .rememberMe(true)
                .build();

        LoginResponse loginResp = LoginResponse.builder()
                .token("jwt-cookie-value")
                .id(1L)
                .username("admin")
                .fullName("Admin")
                .email("admin@techwms.vn")
                .role(Role.QUAN_LY_KHO)
                .build();

        MockHttpServletRequest httpReq = new MockHttpServletRequest("POST", "/api/auth/login");
        httpReq.addHeader("X-Forwarded-Proto", "https");
        when(authService.login(eq(req), any(), any())).thenReturn(loginResp);

        ResponseEntity<ApiResponse<LoginResponse>> respEntity = controller.login(req, httpReq);
        assertEquals(HttpStatus.OK, respEntity.getStatusCode());
        String setCookie = respEntity.getHeaders().getFirst(HttpHeaders.SET_COOKIE);
        assertNotNull(setCookie);
        assertTrue(setCookie.contains("techwms_token=jwt-cookie-value"));
        assertTrue(setCookie.contains("HttpOnly"));
        assertTrue(setCookie.contains("Secure"));
        assertTrue(setCookie.contains("SameSite=Lax"));
        assertTrue(setCookie.contains("Path=/"));
        assertTrue(setCookie.contains("Max-Age=86400"));

        ResponseEntity<ApiResponse<Void>> logoutEntity = controller.logout(new MockHttpServletRequest("POST", "/api/auth/logout"));
        assertEquals(HttpStatus.OK, logoutEntity.getStatusCode());
        String clearedCookie = logoutEntity.getHeaders().getFirst(HttpHeaders.SET_COOKIE);
        assertNotNull(clearedCookie);
        assertTrue(clearedCookie.contains("techwms_token="));
        assertTrue(clearedCookie.contains("Max-Age=0"));
        assertTrue(clearedCookie.contains("HttpOnly"));
    }

    @Test
    @DisplayName("AuthController.getCurrentUser trả 401 khi chưa xác thực")
    void getCurrentUserReturns401WhenUnauthenticated() {
        AuthController controller = new AuthController(authService, employeeService, jwtUtils);
        var resp = controller.getCurrentUser(null);
        assertEquals(HttpStatus.UNAUTHORIZED, resp.getStatusCode());
    }

    @Test
    @DisplayName("JwtAuthenticationFilter xác thực thành công khi JWT nằm trong Cookie")
    void jwtFilterAuthenticatesFromCookie() throws Exception {
        JwtAuthenticationFilter filter = new JwtAuthenticationFilter(jwtUtils, userDetailsService);

        Employee emp = Employee.builder()
                .id(2L)
                .employeeCode("NV001")
                .fullName("Nhân Viên Kho")
                .role(Role.NHAN_VIEN_KHO)
                .active(true)
                .build();

        when(jwtUtils.extractUsername("cookie-jwt")).thenReturn("NV001");
        when(userDetailsService.loadUserByUsername("NV001")).thenReturn(emp);
        when(jwtUtils.isTokenValid("cookie-jwt", emp)).thenReturn(true);

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/products");
        request.setCookies(new Cookie("techwms_token", "cookie-jwt"));
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, filterChain);

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        assertNotNull(auth);
        assertEquals("NV001", auth.getName());
        verify(filterChain).doFilter(request, response);
    }
}
