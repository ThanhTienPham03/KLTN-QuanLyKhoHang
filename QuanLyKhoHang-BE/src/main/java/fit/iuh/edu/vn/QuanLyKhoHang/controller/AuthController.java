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
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Tag(name = "1. Xác thực & Tài khoản (Auth)", description = "Các API đăng nhập, nhận JWT Token, lấy thông tin người dùng và đổi mật khẩu")
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final EmployeeService employeeService;

    public AuthController(AuthService authService, EmployeeService employeeService) {
        this.authService = authService;
        this.employeeService = employeeService;
    }

    @Operation(summary = "Đăng nhập hệ thống", description = "Xác thực email và mật khẩu, trả về JWT Token và thông tin nhân viên")
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(@Valid @RequestBody LoginRequest request) {
        LoginResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập thành công", response));
    }

    @Operation(summary = "Đăng ký tài khoản nhân sự mới (Admin/Quản lý)")
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserResponse>> register(@Valid @RequestBody UserRequest request) {
        UserResponse response = employeeService.createEmployee(request);
        return ResponseEntity.ok(ApiResponse.ok("Tạo tài khoản nhân sự thành công", response));
    }

    @Operation(summary = "Lấy thông tin tài khoản hiện tại từ JWT")
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(@AuthenticationPrincipal Employee employee) {
        return ResponseEntity.ok(ApiResponse.ok(employeeService.mapToResponse(employee)));
    }

    @Operation(summary = "Đổi mật khẩu tài khoản hiện tại")
    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal Employee employee,
            @Valid @RequestBody ChangePasswordRequest request) {
        employeeService.changePassword(employee, request);
        return ResponseEntity.ok(ApiResponse.ok("Đổi mật khẩu thành công", null));
    }
}
