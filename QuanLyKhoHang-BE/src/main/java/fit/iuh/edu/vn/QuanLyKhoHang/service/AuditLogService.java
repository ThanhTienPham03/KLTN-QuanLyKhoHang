package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.audit.AuditLogResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.AuditLog;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.User;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void log(User user, String action, String entityType, Long entityId, String description) {
        AuditLog auditLog = AuditLog.builder()
                .user(user)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .description(description)
                .build();
        auditLogRepository.save(auditLog);
    }

    public List<AuditLogResponse> getAllLogs() {
        return auditLogRepository.findAllWithUser().stream()
                .map(this::mapToResponse)
                .toList();
    }

    public List<AuditLogResponse> getLogsByUser(Long userId) {
        return auditLogRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    private AuditLogResponse mapToResponse(AuditLog log) {
        UserResponse userResp = null;
        if (log.getUser() != null) {
            userResp = UserResponse.builder()
                    .id(log.getUser().getId())
                    .username(log.getUser().getUsername())
                    .fullName(log.getUser().getFullName())
                    .email(log.getUser().getEmail())
                    .role(log.getUser().getRole())
                    .active(log.getUser().isActive())
                    .build();
        }
        return AuditLogResponse.builder()
                .id(log.getId())
                .user(userResp)
                .action(log.getAction())
                .entityType(log.getEntityType())
                .entityId(log.getEntityId())
                .description(log.getDescription())
                .createdAt(log.getCreatedAt())
                .build();
    }
}
