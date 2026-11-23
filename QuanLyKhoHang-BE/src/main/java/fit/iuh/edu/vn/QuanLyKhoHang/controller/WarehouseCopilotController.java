package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotChatRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotChatResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.service.copilot.SpringAiGeminiService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "10. Warehouse Copilot AI", description = "AI Agent Trợ lý Điều hành Kho Thông Minh hỗ trợ Function Calling và xử lý ngôn ngữ tự nhiên")
@RestController
@RequestMapping("/copilot")
@RequiredArgsConstructor
public class WarehouseCopilotController {

    private final SpringAiGeminiService springAiGeminiService;

    @Value("${spring.ai.openai.api-key:}")
    private String geminiApiKey;

    @Operation(summary = "Gửi tin nhắn hoặc lệnh giọng nói đến Warehouse Copilot AI")
    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<CopilotChatResponse>> chat(
            @RequestBody CopilotChatRequest request,
            @AuthenticationPrincipal Employee currentUser) {
        if (currentUser != null) {
            request.setEmployeeId(currentUser.getId());
            request.setEmployeeName(currentUser.getFullName());
            if (currentUser.getRole() != null) {
                request.setRole(currentUser.getRole().name());
            }
        }
        CopilotChatResponse response = springAiGeminiService.processChatWithSpringAi(request);
        return ResponseEntity.ok(ApiResponse.ok("Xử lý thành công", response));
    }

    @Operation(summary = "Lấy danh sách các câu lệnh gợi ý nhanh theo ngữ cảnh")
    @GetMapping("/suggestions")
    public ResponseEntity<ApiResponse<List<String>>> getSuggestions() {
        List<String> suggestions = List.of(
                "Kho còn bao nhiêu cái iPhone 15 Pro Max màu titan?",
                "Kiểm tra máy có IMEI 358912345678901 xem lịch sử thế nào?",
                "Tình hình nhập xuất tháng này thế nào? Đã chốt sổ chưa?",
                "Những mặt hàng nào đang sắp hết?",
                "Gợi ý số lượng đặt hàng kinh tế (EOQ) cho Chuột Logitech",
                "Tạo phiếu xuất cho khách Viettel Post gồm 5 máy iPhone 15 và 10 sạc 20W",
                "Tại sao tôi không xuất được đơn PXK-001?",
                "Kiểm tra vị trí kệ hàng của mã SP-002");
        return ResponseEntity.ok(ApiResponse.ok(suggestions));
    }

    @Operation(summary = "Kiểm tra trạng thái hoạt động của Warehouse Copilot AI")
    @GetMapping("/status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStatus() {
        boolean hasCustomKey = geminiApiKey != null
                && !geminiApiKey.isBlank()
                && !geminiApiKey.contains("DemoKey")
                && !geminiApiKey.contains("YOUR_GEMINI_API_KEY")
                && geminiApiKey.startsWith("AIzaSy");
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "agentName", "Warehouse Copilot",
                "framework", "Spring AI (1.0.0-M4)",
                "provider", "Google Gemini (gemini-1.5-flash)",
                "geminiKeyConfigured", hasCustomKey,
                "engineMode", hasCustomKey ? "SPRING_AI_GEMINI_FUNCTION_CALLING" : "BUILTIN_DETERMINISTIC_DISPATCHER",
                "capabilities", List.of(
                        "Natural Language to Query (Inventory, Serial Trace, Report)",
                        "Proactive Alert & Reorder Suggestion (Low Stock, EOQ)",
                        "Fast Action & Draft Generation (Auto-Drafting, Process Conflict Check)",
                        "Hands-free Mobile Assistant (Speech-to-Text & Text-to-Speech)"),
                "status", "ONLINE",
                "toolCallingEnabled", true)));
    }
}
