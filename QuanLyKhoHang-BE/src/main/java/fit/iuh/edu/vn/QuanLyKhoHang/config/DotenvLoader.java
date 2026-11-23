package fit.iuh.edu.vn.QuanLyKhoHang.config;

import lombok.extern.slf4j.Slf4j;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Tiện ích tự động tải các biến môi trường từ file .env vào System Properties
 * Giúp bảo mật các thông tin nhạy cảm (Gemini API Key, JWT Secret, DB Password)
 * không bị lộ khi commit lên Git repository.
 */
@Slf4j
public class DotenvLoader {

    public static void load() {
        // Tìm kiếm file .env theo các đường dẫn tiềm năng
        List<File> candidates = List.of(
                new File(".env"),
                new File("QuanLyKhoHang-BE/.env"),
                new File("../.env"),
                new File(System.getProperty("user.dir"), ".env"));

        File envFile = null;
        for (File candidate : candidates) {
            if (candidate.exists() && candidate.isFile()) {
                envFile = candidate;
                break;
            }
        }

        if (envFile == null) {
            log.info(
                    "Không tìm thấy file .env tại thư mục gốc. Sử dụng cấu hình mặc định hoặc biến môi trường hệ điều hành.");
            return;
        }

        log.info("Đang tải biến môi trường bảo mật từ: {}", envFile.getAbsolutePath());

        int loadedCount = 0;
        try (BufferedReader reader = new BufferedReader(new FileReader(envFile, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                line = line.trim();

                // Bỏ qua dòng trống hoặc dòng ghi chú bắt đầu bằng #
                if (line.isEmpty() || line.startsWith("#")) {
                    continue;
                }

                int equalIndex = line.indexOf('=');
                if (equalIndex > 0) {
                    String key = line.substring(0, equalIndex).trim();
                    String value = line.substring(equalIndex + 1).trim();

                    // Loại bỏ dấu ngoặc kép hoặc ngoặc đơn bọc ngoài giá trị nếu có
                    if ((value.startsWith("\"") && value.endsWith("\"")) ||
                            (value.startsWith("'") && value.endsWith("'"))) {
                        if (value.length() >= 2) {
                            value = value.substring(1, value.length() - 1);
                        }
                    }

                    // Chỉ đặt nếu System Property chưa có (ưu tiên biến truyền trực tiếp từ JVM
                    // command line)
                    if (System.getProperty(key) == null) {
                        System.setProperty(key, value);
                        loadedCount++;
                    }
                }
            }
            log.info("Đã tải thành công {} biến môi trường từ file .env vào hệ thống.", loadedCount);
        } catch (Exception e) {
            log.warn("Lỗi khi đọc file .env: {}", e.getMessage());
        }
    }
}
