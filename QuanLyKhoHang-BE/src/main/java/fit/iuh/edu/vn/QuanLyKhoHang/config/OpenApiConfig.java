package fit.iuh.edu.vn.QuanLyKhoHang.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    private static final String SECURITY_SCHEME_NAME = "Bearer Authentication";

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("TechWMS Pro - Hệ Thống Quản Lý Kho Hàng Thông Minh API")
                        .description("### Đề tài Khóa Luận Tốt Nghiệp: Quản lý Kho Hàng Điện tử & Thiết bị Công nghệ\n\n"
                                + "Hệ thống hỗ trợ quản lý định danh Serial/IMEI, luồng phê duyệt chứng từ xuất nhập 2 bước, theo dõi thẻ kho và chốt sổ kế toán.\n\n"
                                + "- **Khoa**: Công nghệ Thông tin\n"
                                + "- **Trường**: Đại học Công nghiệp TP.HCM (IUH)\n"
                                + "- **Tác giả**: Nhóm Thực Hiện KLTN TechWMS Pro")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("Nhóm KLTN TechWMS Pro (IUH)")
                                .email("kltn.techwms@fit.iuh.edu.vn")
                                .url("https://fit.iuh.edu.vn"))
                        .license(new License()
                                .name("Apache 2.0")
                                .url("https://www.apache.org/licenses/LICENSE-2.0.html")))
                .servers(List.of(
                        new Server().url("/api").description("Máy chủ Backend API Local (Context Path: /api)")
                ))
                .addSecurityItem(new SecurityRequirement().addList(SECURITY_SCHEME_NAME))
                .components(new Components()
                        .addSecuritySchemes(SECURITY_SCHEME_NAME, new SecurityScheme()
                                .name(SECURITY_SCHEME_NAME)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Nhập chuỗi JWT Token sau khi gọi endpoint `/api/auth/login` (bấm nút **Authorize** ở góc trên bên phải để áp dụng cho toàn bộ các API được bảo vệ).")));
    }
}

