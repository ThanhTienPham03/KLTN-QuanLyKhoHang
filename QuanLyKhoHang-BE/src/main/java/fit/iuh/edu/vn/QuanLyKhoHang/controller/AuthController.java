package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.ChangePasswordRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.LoginRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.LoginResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.service.AuthService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.EmployeeService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final EmployeeService employeeService;

    public AuthController(AuthService authService, EmployeeService employeeService) {
        this.authService = authService;
        this.employeeService = employeeService;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(@Valid @RequestBody LoginRequest request) {
        LoginResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập thành công", response));
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserResponse>> register(@Valid @RequestBody UserRequest request) {
        UserResponse response = employeeService.createEmployee(request);
        return ResponseEntity.ok(ApiResponse.ok("Tạo tài khoản nhân sự thành công", response));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(@AuthenticationPrincipal Employee employee) {
        return ResponseEntity.ok(ApiResponse.ok(employeeService.mapToResponse(employee)));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal Employee employee,
            @Valid @RequestBody ChangePasswordRequest request) {
        employeeService.changePassword(employee, request);
        return ResponseEntity.ok(ApiResponse.ok("Đổi mật khẩu thành công", null));
    }
}
