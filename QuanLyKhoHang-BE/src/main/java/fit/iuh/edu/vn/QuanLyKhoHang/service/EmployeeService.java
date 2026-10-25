package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.ChangePasswordRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.Role;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.EmployeeRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;

    public EmployeeService(EmployeeRepository employeeRepository, PasswordEncoder passwordEncoder) {
        this.employeeRepository = employeeRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UserResponse> getAllEmployees() {
        return employeeRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public UserResponse getEmployeeById(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên với ID: " + id));
        return mapToResponse(employee);
    }

    @Transactional
    public UserResponse createEmployee(UserRequest req) {
        String code = req.getUsername().trim();
        if (employeeRepository.existsByEmployeeCode(code)) {
            throw new BadRequestException("Mã nhân viên '" + code + "' đã tồn tại!");
        }

        if (req.getEmail() != null && employeeRepository.existsByEmail(req.getEmail().trim())) {
            throw new BadRequestException("Email '" + req.getEmail().trim() + "' đã được sử dụng!");
        }

        String rawPassword = (req.getPassword() != null && !req.getPassword().trim().isEmpty())
                ? req.getPassword() : "123456";

        Employee employee = Employee.builder()
                .employeeCode(code)
                .fullName(req.getFullName().trim())
                .email(req.getEmail().trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(rawPassword))
                .role(req.getRole() != null ? req.getRole() : Role.NHAN_VIEN_KHO)
                .active(true)
                .build();

        Employee saved = employeeRepository.save(employee);
        return mapToResponse(saved);
    }

    @Transactional
    public UserResponse updateEmployee(Long id, UserRequest req) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên với ID: " + id));

        employee.setFullName(req.getFullName().trim());
        if (req.getRole() != null) {
            employee.setRole(req.getRole());
        }

        if (req.getPassword() != null && !req.getPassword().trim().isEmpty()) {
            employee.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        }

        Employee saved = employeeRepository.save(employee);
        return mapToResponse(saved);
    }

    @Transactional
    public void toggleStatus(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên với ID: " + id));
        employee.setActive(!employee.isActive());
        employeeRepository.save(employee);
    }

    @Transactional
    public void changePassword(Employee employee, ChangePasswordRequest req) {
        if (!passwordEncoder.matches(req.getOldPassword(), employee.getPasswordHash())) {
            throw new BadRequestException("Mật khẩu hiện tại không chính xác!");
        }
        if (req.getNewPassword().length() < 6) {
            throw new BadRequestException("Mật khẩu mới phải có ít nhất 6 ký tự!");
        }
        employee.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        employeeRepository.save(employee);
    }

    public UserResponse mapToResponse(Employee emp) {
        return UserResponse.builder()
                .id(emp.getId())
                .username(emp.getEmployeeCode())
                .fullName(emp.getFullName())
                .email(emp.getEmail())
                .role(emp.getRole())
                .active(emp.isActive())
                .createdAt(emp.getCreatedAt())
                .build();
    }
}
