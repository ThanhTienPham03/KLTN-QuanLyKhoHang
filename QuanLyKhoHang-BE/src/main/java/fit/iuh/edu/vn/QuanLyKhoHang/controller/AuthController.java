package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.ChangePasswordRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.LoginRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.LoginResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.security.JwtCookieHelper;
import fit.iuh.edu.vn.QuanLyKhoHang.security.JwtUtils;
import fit.iuh.edu.vn.QuanLyKhoHang.service.AuthService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.EmployeeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Tag(name = "1. Xác thực & Tài khoản (Auth)", description = "Các API đăng nhập, nhận JWT Token (HttpOnly Cookie / Bearer), đăng xuất, lấy thông tin người dùng và đổi mật khẩu")
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final EmployeeService employeeService;
    private final JwtUtils jwtUtils;

    @Value("${app.jwt.cookie-name:" + JwtCookieHelper.DEFAULT_COOKIE_NAME + "}")
    private String jwtCookieName = JwtCookieHelper.DEFAULT_COOKIE_NAME;

    @Value("${app.jwt.cookie-same-site:Lax}")
    private String jwtCookieSameSite = "Lax";

    @Value("${app.jwt.cookie-secure:auto}")
    private String jwtCookieSecure = "auto";

    public AuthController(AuthService authService, EmployeeService employeeService, JwtUtils jwtUtils) {
        this.authService = authService;
        this.employeeService = employeeService;
        this.jwtUtils = jwtUtils;
    }

    @Operation(summary = "Đăng nhập hệ thống", description = "Xác thực tài khoản và mật khẩu, thiết lập HttpOnly Cookie chứa JWT và trả về thông tin nhân viên")
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        String clientIp = extractClientIp(httpRequest);
        String userAgent = httpRequest != null ? httpRequest.getHeader("User-Agent") : null;
        LoginResponse response = authService.login(request, clientIp, userAgent);

        boolean rememberMe = !Boolean.FALSE.equals(request.getRememberMe());
        long maxAgeSeconds = rememberMe ? Math.max(1L, jwtUtils.getJwtExpirationMs() / 1000L) : -1L;
        boolean secure = JwtCookieHelper.resolveSecureFlag(httpRequest, jwtCookieSecure);

        ResponseCookie jwtCookie = JwtCookieHelper.buildJwtCookie(
                jwtCookieName,
                response.getToken(),
                maxAgeSeconds,
                jwtCookieSameSite,
                secure
        );

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, jwtCookie.toString())
                .body(ApiResponse.ok("Đăng nhập thành công", response));
    }

    @Operation(summary = "Đăng xuất hệ thống", description = "Xóa HttpOnly Cookie chứa JWT trên trình duyệt")
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpServletRequest httpRequest) {
        boolean secure = JwtCookieHelper.resolveSecureFlag(httpRequest, jwtCookieSecure);
        ResponseCookie clearedCookie = JwtCookieHelper.buildJwtCookie(
                jwtCookieName,
                "",
                0L,
                jwtCookieSameSite,
                secure
        );
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearedCookie.toString())
                .body(ApiResponse.ok("Đăng xuất thành công", null));
    }

    private String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return null;
        }
        String ip = request.getHeader("X-Forwarded-For");
        if (ip != null && !ip.isBlank() && !"unknown".equalsIgnoreCase(ip)) {
            ip = ip.split(",")[0].trim();
        } else {
            ip = request.getHeader("X-Real-IP");
        }
        if (ip == null || ip.isBlank() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }
        if ("0:0:0:0:0:0:0:1".equals(ip) || "::1".equals(ip)) {
            return "127.0.0.1";
        }
        return ip;
    }

    @Operation(summary = "Đăng ký tài khoản nhân sự mới (Admin/Quản lý)")
    @PostMapping("/register")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('QUAN_LY_KHO')")
    public ResponseEntity<ApiResponse<UserResponse>> register(@Valid @RequestBody UserRequest request) {
        UserResponse response = employeeService.createEmployee(request);
        return ResponseEntity.ok(ApiResponse.ok("Tạo tài khoản nhân sự thành công", response));
    }

    @Operation(summary = "Lấy thông tin tài khoản hiện tại từ JWT")
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(@AuthenticationPrincipal Employee employee) {
        if (employee == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ApiResponse.error("Chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập lại!"));
        }
        return ResponseEntity.ok(ApiResponse.ok(employeeService.mapToResponse(employee)));
    }

    @Operation(summary = "Đổi mật khẩu tài khoản hiện tại")
    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal Employee employee,
            @Valid @RequestBody ChangePasswordRequest request) {
        if (employee == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ApiResponse.error("Chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập lại!"));
        }
        employeeService.changePassword(employee, request);
        return ResponseEntity.ok(ApiResponse.ok("Đổi mật khẩu thành công", null));
    }
}
