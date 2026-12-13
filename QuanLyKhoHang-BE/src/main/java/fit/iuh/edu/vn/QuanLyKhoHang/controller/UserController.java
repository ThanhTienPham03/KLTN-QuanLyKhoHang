package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.service.EmployeeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "10. Quản lý Nhân sự & Phân quyền (Users)", description = "Các API quản lý tài khoản người dùng và trạng thái hoạt động")
@RestController
@RequestMapping("/users")
@PreAuthorize("hasRole('QUAN_LY_KHO')")
public class UserController {

    private final EmployeeService employeeService;

    public UserController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    @Operation(summary = "Lấy danh sách tất cả người dùng hệ thống")
    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers() {
        return ResponseEntity.ok(ApiResponse.ok(employeeService.getAllEmployees()));
    }

    @Operation(summary = "Lấy thông tin người dùng theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(employeeService.getEmployeeById(id)));
    }

    @Operation(summary = "Tạo mới tài khoản người dùng")
    @PostMapping
    public ResponseEntity<ApiResponse<UserResponse>> createUser(
            @Valid @RequestBody UserRequest req,
            @AuthenticationPrincipal Employee currentUser) {
        UserResponse created = employeeService.createEmployee(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo người dùng thành công", created));
    }

    @Operation(summary = "Cập nhật thông tin người dùng")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserRequest req,
            @AuthenticationPrincipal Employee currentUser) {
        UserResponse updated = employeeService.updateEmployee(id, req);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật người dùng thành công", updated));
    }

    @Operation(summary = "Kích hoạt / Vô hiệu hóa tài khoản người dùng")
    @PatchMapping("/{id}/toggle-active")
    public ResponseEntity<ApiResponse<Void>> toggleActive(
            @PathVariable Long id,
            @AuthenticationPrincipal Employee currentUser) {
        employeeService.toggleStatus(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái người dùng thành công", null));
    }

    @Operation(summary = "Xóa tài khoản người dùng")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(
            @PathVariable Long id,
            @AuthenticationPrincipal Employee currentUser) {
        employeeService.deleteEmployee(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Xóa người dùng thành công", null));
    }
}
