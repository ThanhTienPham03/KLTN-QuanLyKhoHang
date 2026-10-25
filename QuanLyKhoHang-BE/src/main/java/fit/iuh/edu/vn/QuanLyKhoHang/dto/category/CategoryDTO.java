package fit.iuh.edu.vn.QuanLyKhoHang.dto.category;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class    CategoryDTO {
    private Long id;
    private String code;

    @NotBlank(message = "Tên danh mục không được để trống")
    private String name;

    private String description;

    @Builder.Default
    private Integer productCount = 0;
    private LocalDateTime createdAt;
}
