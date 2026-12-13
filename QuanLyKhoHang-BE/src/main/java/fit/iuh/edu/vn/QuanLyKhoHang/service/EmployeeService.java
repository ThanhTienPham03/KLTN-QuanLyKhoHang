package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.ChangePasswordRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.Role;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.EmployeeRepository;
import org.springframework.dao.DataIntegrityViolationException;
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
    private final WarehouseEventPublisher eventPublisher;

    public EmployeeService(EmployeeRepository employeeRepository,
                           PasswordEncoder passwordEncoder,
                           WarehouseEventPublisher eventPublisher) {
        this.employeeRepository = employeeRepository;
        this.passwordEncoder = passwordEncoder;
        this.eventPublisher = eventPublisher;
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
        if (employeeRepository.existsByEmployeeCodeIgnoreCase(code)) {
            throw new BadRequestException("Mã nhân viên '" + code + "' đã tồn tại!");
        }

        String rawEmail = req.getEmail() != null ? req.getEmail().trim() : "";
        if (!rawEmail.isEmpty() && employeeRepository.existsByEmailIgnoreCase(rawEmail)) {
            throw new BadRequestException("Email '" + rawEmail + "' đã tồn tại trong hệ thống! Không thể tạo tài khoản.");
        }

        String rawPassword;
        if (req.getPassword() != null && !req.getPassword().trim().isEmpty()) {
            if (req.getPassword().trim().length() < 6) {
                throw new BadRequestException("Mật khẩu phải có ít nhất 6 ký tự!");
            }
            rawPassword = req.getPassword().trim();
        } else {
            rawPassword = "123456";
        }

        Employee employee = Employee.builder()
                .employeeCode(code)
                .fullName(req.getFullName().trim())
                .email(rawEmail.toLowerCase())
                .passwordHash(passwordEncoder.encode(rawPassword))
                .role(req.getRole() != null ? req.getRole() : Role.NHAN_VIEN_KHO)
                .active(true)
                .build();

        Employee saved = employeeRepository.save(employee);
        eventPublisher.publish("STAFF_CHANGED", "STAFF", saved.getId(), saved.getEmployeeCode(), "CREATED",
                "Tài khoản nhân sự " + saved.getFullName() + " vừa được tạo");
        return mapToResponse(saved);
    }

    @Transactional
    public UserResponse updateEmployee(Long id, UserRequest req) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên với ID: " + id));

        if (req.getFullName() != null && !req.getFullName().trim().isEmpty()) {
            employee.setFullName(req.getFullName().trim());
        }

        if (req.getEmail() != null && !req.getEmail().trim().isEmpty()) {
            String newEmail = req.getEmail().trim().toLowerCase();
            if (!newEmail.equalsIgnoreCase(employee.getEmail()) && employeeRepository.existsByEmailIgnoreCase(newEmail)) {
                throw new BadRequestException("Email '" + newEmail + "' đã tồn tại trong hệ thống! Vui lòng chọn email khác.");
            }
            employee.setEmail(newEmail);
        }

        if (req.getRole() != null) {
            employee.setRole(req.getRole());
        }

        if (req.getPassword() != null && !req.getPassword().trim().isEmpty()) {
            if (req.getPassword().trim().length() < 6) {
                throw new BadRequestException("Mật khẩu mới phải có ít nhất 6 ký tự!");
            }
            employee.setPasswordHash(passwordEncoder.encode(req.getPassword().trim()));
        }

        Employee saved = employeeRepository.save(employee);
        eventPublisher.publish("STAFF_CHANGED", "STAFF", saved.getId(), saved.getEmployeeCode(), "UPDATED",
                "Thông tin nhân sự " + saved.getFullName() + " vừa được cập nhật");
        return mapToResponse(saved);
    }

    @Transactional
    public void deleteEmployee(Long id, Employee currentUser) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên với ID: " + id));

        if (currentUser != null && currentUser.getId() != null && currentUser.getId().equals(id)) {
            throw new BadRequestException("Bạn không thể tự xóa tài khoản của chính mình!");
        }

        try {
            String empCode = employee.getEmployeeCode();
            String empName = employee.getFullName();
            employeeRepository.delete(employee);
            employeeRepository.flush();
            eventPublisher.publish("STAFF_CHANGED", "STAFF", id, empCode, "DELETED",
                    "Tài khoản nhân sự " + empName + " đã bị xóa", currentUser);
        } catch (DataIntegrityViolationException ex) {
            throw new BadRequestException("Không thể xóa tài khoản '" + employee.getFullName() + "' vì đã phát sinh dữ liệu phiếu nhập/xuất kho hoặc giao dịch! Bạn hãy chọn 'Khóa tài khoản' để lưu vết dữ liệu.");
        }
    }

    @Transactional
    public void toggleStatus(Long id) {
        toggleStatus(id, null);
    }

    @Transactional
    public void toggleStatus(Long id, Employee currentUser) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên với ID: " + id));
        if (currentUser != null && currentUser.getId() != null && currentUser.getId().equals(id)) {
            throw new BadRequestException("Bạn không thể tự khóa tài khoản của chính mình!");
        }
        employee.setActive(!employee.isActive());
        employeeRepository.save(employee);
        eventPublisher.publish("STAFF_CHANGED", "STAFF", employee.getId(), employee.getEmployeeCode(),
                employee.isActive() ? "ACTIVE" : "INACTIVE",
                "Tài khoản " + employee.getFullName() + (employee.isActive() ? " đã được kích hoạt" : " đã bị khóa"),
                currentUser);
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
