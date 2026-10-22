package fit.iuh.edu.vn.QuanLyKhoHang.dto.audit;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLogResponse {
    private Long id;
    private UserResponse user;
    private String action;
    private String entityType;
    private Long entityId;
    private String description;
    private LocalDateTime createdAt;
}
