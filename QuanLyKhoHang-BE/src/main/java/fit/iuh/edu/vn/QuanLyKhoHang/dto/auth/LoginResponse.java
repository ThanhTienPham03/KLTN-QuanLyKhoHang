package fit.iuh.edu.vn.QuanLyKhoHang.dto.auth;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.Role;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginResponse {
    private String token;

    @Builder.Default
    private String type = "Bearer";

    private Long id;
    private String username;
    private String fullName;
    private String email;
    private Role role;
}
