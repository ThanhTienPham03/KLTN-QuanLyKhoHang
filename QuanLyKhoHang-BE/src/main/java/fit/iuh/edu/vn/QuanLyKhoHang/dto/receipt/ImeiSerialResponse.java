package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ImeiSerialResponse {
    private Long id;
    private String imei;
    private String sku;
    private String name;
    private String category;
    private String supplier;
    private String status;
    private String rawStatus;
    private LocalDateTime createdAt;
}
