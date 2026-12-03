package fit.iuh.edu.vn.QuanLyKhoHang;

import fit.iuh.edu.vn.QuanLyKhoHang.config.DotenvLoader;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class QuanLyKhoHangApplication {
    public static void main(String[] args) {
        // Tải biến môi trường bảo mật từ file .env trước khi Spring Boot khởi tạo
        // context
        DotenvLoader.load();
        SpringApplication.run(QuanLyKhoHangApplication.class, args);
    }
}
