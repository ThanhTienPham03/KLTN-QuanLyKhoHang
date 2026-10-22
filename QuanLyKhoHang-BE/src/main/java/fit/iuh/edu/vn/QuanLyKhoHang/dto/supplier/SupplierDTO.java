package fit.iuh.edu.vn.QuanLyKhoHang.dto.supplier;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupplierDTO {
    private Long id;
    private String code;

    @NotBlank(message = "Tên nhà cung cấp không được để trống")
    private String name;

    private String phone;
    private String address;
    private String email;
    private String taxCode;

    @Builder.Default
    private boolean active = true;
    private LocalDateTime createdAt;
}
