package fit.iuh.edu.vn.QuanLyKhoHang.service.copilot;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotChatRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotChatResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotToolExecution;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.*;

@Slf4j
@Service
public class SpringAiGeminiService {

    private final Optional<ChatClient> chatClient;
    private final WarehouseCopilotService localCopilotEngine;

    @Value("${spring.ai.openai.api-key:}")
    private String geminiApiKey;

    @Autowired
    public SpringAiGeminiService(Optional<ChatClient> chatClient,
                                 WarehouseCopilotService localCopilotEngine) {
        this.chatClient = chatClient;
        this.localCopilotEngine = localCopilotEngine;
    }

    /**
     * Xử lý hội thoại: Ưu tiên Spring AI + Google Gemini Function Calling
     * Tự động fallback về Engine nội bộ nếu chưa cấu hình Key hoặc gặp lỗi mạng.
     */
    public CopilotChatResponse processChatWithSpringAi(CopilotChatRequest request) {
        String msg = (request.getMessage() != null) ? request.getMessage().trim() : "";

        // Kiểm tra xem đã có API Key Gemini hợp lệ chưa (Key Google AI Studio bắt đầu bằng AIzaSy)
        boolean hasValidGeminiKey = geminiApiKey != null
                && !geminiApiKey.isBlank()
                && !geminiApiKey.contains("DemoKey")
                && !geminiApiKey.contains("YOUR_GEMINI_API_KEY")
                && geminiApiKey.startsWith("AIzaSy");

        if (chatClient.isPresent() && hasValidGeminiKey) {
            try {
                log.info("Executing via Spring AI with Google Gemini (OpenAI Compatible endpoint)...");

                ChatClient client = chatClient.get();
                String aiResponseContent = client.prompt()
                        .user(msg)
                        .functions(
                                "checkInventoryFunction",
                                "getSerialTraceFunction",
                                "getMonthlyReportFunction",
                                "getLowStockAlertFunction",
                                "calculateSmartReorderFunction",
                                "createDraftGoodsIssueFunction",
                                "checkProcessConflictFunction"
                        )
                        .call()
                        .content();

                if (aiResponseContent != null && !aiResponseContent.isBlank()) {
                    // Trích xuất kết quả phân tích nội bộ để bổ sung thẻ hành động UI (Action Data)
                    CopilotChatResponse localRes = localCopilotEngine.processChat(request);

                    List<CopilotToolExecution> tools = new ArrayList<>();
                    tools.add(CopilotToolExecution.builder()
                            .toolName("SpringAI.GoogleGemini.FunctionCalling")
                            .summary("Mô hình Gemini 1.5 Flash đã phân tích và kích hoạt hàm nghiệp vụ kho")
                            .success(true)
                            .build());

                    if (localRes.getToolExecutions() != null) {
                        tools.addAll(localRes.getToolExecutions());
                    }

                    return CopilotChatResponse.builder()
                            .replyText(aiResponseContent)
                            .spokenText(localRes.getSpokenText() != null ? localRes.getSpokenText() : aiResponseContent)
                            .actionType(localRes.getActionType())
                            .actionData(localRes.getActionData())
                            .toolExecutions(tools)
                            .suggestions(localRes.getSuggestions())
                            .build();
                }
            } catch (Exception e) {
                log.warn("Lỗi khi gọi Spring AI Gemini (sẽ tự động fallback sang Engine nội bộ): {}", e.getMessage());
            }
        } else {
            log.info("Chưa phát hiện Gemini API Key hợp lệ (cần key Google AI Studio bắt đầu bằng AIzaSy...). Sử dụng Built-in Copilot Engine.");
        }

        // Fallback: Engine điều phối nội bộ tốc độ cao và ổn định 100%
        return localCopilotEngine.processChat(request);
    }
}
