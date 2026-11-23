package fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CopilotChatRequest {
    private String message;
    private List<ChatMessageItem> history;
    private String role;
    private Long employeeId;
    private String employeeName;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChatMessageItem {
        private String role; // "user" | "assistant" | "system"
        private String content;
    }
}
