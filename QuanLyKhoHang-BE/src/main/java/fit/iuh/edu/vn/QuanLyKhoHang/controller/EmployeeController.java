package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.service.EmployeeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/employees")
@PreAuthorize("hasRole('QUAN_LY_KHO')")
public class EmployeeController {

    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllEmployees() {
        List<UserResponse> list = employeeService.getAllEmployees();
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách nhân viên thành công", list));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> getEmployeeById(@PathVariable Long id) {
        UserResponse response = employeeService.getEmployeeById(id);
        return ResponseEntity.ok(ApiResponse.ok("Lấy thông tin nhân viên thành công", response));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserResponse>> createEmployee(@Valid @RequestBody UserRequest request) {
        UserResponse response = employeeService.createEmployee(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo nhân viên thành công", response));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> updateEmployee(
            @PathVariable Long id,
            @Valid @RequestBody UserRequest request) {
        UserResponse response = employeeService.updateEmployee(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật nhân viên thành công", response));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<Void>> toggleStatus(@PathVariable Long id) {
        employeeService.toggleStatus(id);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái nhân viên thành công", null));
    }
}
