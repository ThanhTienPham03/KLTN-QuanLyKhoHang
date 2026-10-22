package fit.iuh.edu.vn.QuanLyKhoHang.dto.audit;

import java.time.LocalDateTime;

public class AuditLogDTO {
    private Long id;
    private UserInfo user;
    private String action;
    private String entityType;
    private Long entityId;
    private String description;
    private LocalDateTime createdAt;

    public AuditLogDTO() {}

    public AuditLogDTO(Long id, UserInfo user, String action, String entityType, Long entityId, String description, LocalDateTime createdAt) {
        this.id = id; this.user = user; this.action = action; this.entityType = entityType;
        this.entityId = entityId; this.description = description; this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public UserInfo getUser() { return user; }
    public void setUser(UserInfo user) { this.user = user; }
    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }
    public String getEntityType() { return entityType; }
    public void setEntityType(String entityType) { this.entityType = entityType; }
    public Long getEntityId() { return entityId; }
    public void setEntityId(Long entityId) { this.entityId = entityId; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public static class UserInfo {
        private Long id;
        private String username;
        private String fullName;

        public UserInfo() {}
        public UserInfo(Long id, String username, String fullName) {
            this.id = id; this.username = username; this.fullName = fullName;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }
        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
    }
}
