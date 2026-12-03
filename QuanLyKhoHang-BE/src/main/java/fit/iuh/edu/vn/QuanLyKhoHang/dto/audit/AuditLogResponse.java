package fit.iuh.edu.vn.QuanLyKhoHang.dto.audit;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;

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
    private String referenceCode;
    private String productName;
    private String sku;
    private Integer quantityChange;
    private List<String> serials;
    private String description;
    private String ipAddress;
    private LocalDateTime createdAt;
}
