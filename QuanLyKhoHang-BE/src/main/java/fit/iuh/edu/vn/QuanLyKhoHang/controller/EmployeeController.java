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

@Tag(name = "10. Quản lý Nhân sự & Phân quyền (Employees)", description = "Quản lý danh sách nhân viên kho, tài khoản và phân quyền vai trò (QUAN_LY_KHO, NHAN_VIEN_KHO)")
@RestController
@RequestMapping("/employees")
@PreAuthorize("hasRole('QUAN_LY_KHO')")
public class EmployeeController {

    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    @Operation(summary = "Lấy danh sách tất cả nhân viên (Quản lý kho)")
    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllEmployees() {
        List<UserResponse> list = employeeService.getAllEmployees();
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách nhân viên thành công", list));
    }

    @Operation(summary = "Lấy thông tin nhân viên theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> getEmployeeById(@PathVariable Long id) {
        UserResponse response = employeeService.getEmployeeById(id);
        return ResponseEntity.ok(ApiResponse.ok("Lấy thông tin nhân viên thành công", response));
    }

    @Operation(summary = "Tạo mới tài khoản nhân viên")
    @PostMapping
    public ResponseEntity<ApiResponse<UserResponse>> createEmployee(@Valid @RequestBody UserRequest request) {
        UserResponse response = employeeService.createEmployee(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo nhân viên thành công", response));
    }

    @Operation(summary = "Cập nhật thông tin nhân viên")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> updateEmployee(
            @PathVariable Long id,
            @Valid @RequestBody UserRequest request) {
        UserResponse response = employeeService.updateEmployee(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật nhân viên thành công", response));
    }

    @Operation(summary = "Kích hoạt hoặc vô hiệu hóa tài khoản nhân viên")
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<Void>> toggleStatus(
            @PathVariable Long id,
            @AuthenticationPrincipal Employee currentUser) {
        employeeService.toggleStatus(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái nhân viên thành công", null));
    }
}
