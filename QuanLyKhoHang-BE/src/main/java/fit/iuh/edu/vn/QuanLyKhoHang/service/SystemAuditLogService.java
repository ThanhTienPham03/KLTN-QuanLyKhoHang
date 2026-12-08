package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.SystemAuditLog;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.Role;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.SystemAuditLogRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Service
public class SystemAuditLogService {

    private final SystemAuditLogRepository systemAuditLogRepository;
    private final WarehouseEventPublisher eventPublisher;

    public SystemAuditLogService(SystemAuditLogRepository systemAuditLogRepository) {
        this(systemAuditLogRepository, null);
    }

    @Autowired
    public SystemAuditLogService(SystemAuditLogRepository systemAuditLogRepository,
                                 WarehouseEventPublisher eventPublisher) {
        this.systemAuditLogRepository = systemAuditLogRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public void recordLogin(Employee employee, String ipAddress, String userAgent) {
        if (employee == null) {
            return;
        }
        try {
            String roleLabel = employee.getRole() == Role.QUAN_LY_KHO ? "Quản lý kho" : "Nhân viên kho";
            String channel = resolveClientChannel(userAgent);
            StringBuilder desc = new StringBuilder();
            desc.append("Đăng nhập hệ thống thành công (")
                    .append(roleLabel)
                    .append(")");
            if (channel != null) {
                desc.append(" • Thiết bị: ").append(channel);
            }

            SystemAuditLog entry = SystemAuditLog.builder()
                    .employee(employee)
                    .action("DANG_NHAP")
                    .entityType("AUTH")
                    .description(desc.toString())
                    .ipAddress(ipAddress)
                    .createdAt(LocalDateTime.now())
                    .build();
            systemAuditLogRepository.save(entry);
            if (eventPublisher != null) {
                eventPublisher.publish(
                        "AUDIT_LOG_UPDATED",
                        "AUDIT_LOG",
                        entry.getId(),
                        null,
                        "LOGGED",
                        null,
                        employee
                );
            }
        } catch (Exception ex) {
            log.warn("Không thể ghi nhận nhật ký đăng nhập cho {}: {}", employee.getEmail(), ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<SystemAuditLog> getAllLogs() {
        return systemAuditLogRepository.findAllWithEmployeeOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public List<SystemAuditLog> getLogsByUser(Long employeeId) {
        return systemAuditLogRepository.findByEmployeeIdOrderByCreatedAtDesc(employeeId);
    }

    private String resolveClientChannel(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) {
            return null;
        }
        String ua = userAgent.toLowerCase();
        if (ua.contains("expo") || ua.contains("okhttp") || ua.contains("cfnetwork") || ua.contains("dalvik") || ua.contains("reactnative")) {
            return "Ứng dụng Mobile";
        }
        if (ua.contains("mozilla") || ua.contains("chrome") || ua.contains("safari") || ua.contains("edg") || ua.contains("firefox")) {
            return "Trình duyệt Web";
        }
        return "API Client";
    }
}
