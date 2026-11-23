package fit.iuh.edu.vn.QuanLyKhoHang.config;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotChatRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot.CopilotChatResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.service.copilot.WarehouseCopilotService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Description;

import java.util.Map;
import java.util.function.Function;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class SpringAiCopilotConfig {

    private final WarehouseCopilotService warehouseCopilotService;

    @Bean
    @ConditionalOnBean(ChatModel.class)
    public ChatClient copilotChatClient(ChatModel chatModel) {
        return ChatClient.builder(chatModel)
                .defaultSystem(
                        "Bạn là Warehouse Copilot — Trợ lý Điều hành Kho Thông Minh cấp cao của hệ thống TechWMS Pro. " +
                        "Bạn có toàn quyền gọi hàm (Function Calling / Tool Calling) để tra cứu dữ liệu kho trực tiếp. " +
                        "Hãy luôn ưu tiên gọi các hàm nghiệp vụ được cung cấp khi nhận được câu hỏi về tồn kho, Serial/IMEI, " +
                        "báo cáo tổng hợp, cảnh báo hàng sắp hết, đề xuất nhập hàng EOQ, hoặc tạo dự thảo phiếu xuất. " +
                        "Trả lời bằng tiếng Việt chuyên nghiệp, ngắn gọn, súc tích và chính xác."
                )
                .build();
    }

    // =========================================================================================
    // SPRING AI TOOLS / FUNCTIONS DEFINITION (GEMINI TOOL CALLING)
    // =========================================================================================

    public record InventoryQueryRequest(
            @JsonProperty(required = true)
            @JsonPropertyDescription("Tên thiết bị, SKU hoặc từ khóa cần tra cứu tồn kho, ví dụ: iPhone 15 Pro Max, Chuột Logitech")
            String keyword
    ) {}

    @Bean
    @Description("Kiểm tra tồn kho tức thì: Trả về số lượng tổng tồn kho, số lượng có sẵn và số lượng đang chờ xuất")
    public Function<InventoryQueryRequest, Object> checkInventoryFunction() {
        return req -> {
            log.info("Spring AI Tool Call -> checkInventoryFunction with keyword: {}", req.keyword());
            CopilotChatResponse res = warehouseCopilotService.processChat(
                    CopilotChatRequest.builder().message("Kho còn bao nhiêu " + req.keyword()).build()
            );
            return Map.of(
                    "replyText", res.getReplyText(),
                    "spokenText", res.getSpokenText(),
                    "actionData", res.getActionData() != null ? res.getActionData() : Map.of()
            );
        };
    }

    public record SerialTraceRequest(
            @JsonProperty(required = true)
            @JsonPropertyDescription("Dãy số Serial hoặc IMEI 14-16 chữ số cần truy vết nguồn gốc xuất xứ")
            String serialNumber
    ) {}

    @Bean
    @Description("Tra cứu vết Serial/IMEI chuyên sâu: Xem nhà cung cấp nhập, ngày nhập, số phiếu PNK, người duyệt và lịch sử giao dịch")
    public Function<SerialTraceRequest, Object> getSerialTraceFunction() {
        return req -> {
            log.info("Spring AI Tool Call -> getSerialTraceFunction with serial: {}", req.serialNumber());
            CopilotChatResponse res = warehouseCopilotService.processChat(
                    CopilotChatRequest.builder().message("Kiểm tra máy có IMEI " + req.serialNumber()).build()
            );
            return Map.of(
                    "replyText", res.getReplyText(),
                    "spokenText", res.getSpokenText(),
                    "actionData", res.getActionData() != null ? res.getActionData() : Map.of()
            );
        };
    }

    public record MonthlyReportRequest(
            @JsonPropertyDescription("Tháng cần xem báo cáo (1-12), để trống nếu xem tháng hiện tại")
            Integer month,
            @JsonPropertyDescription("Năm cần xem báo cáo, để trống nếu xem năm hiện tại")
            Integer year
    ) {}

    @Bean
    @Description("Báo cáo tổng hợp tình hình nhập xuất kho và kiểm tra trạng thái chốt sổ kỳ kho")
    public Function<MonthlyReportRequest, Object> getMonthlyReportFunction() {
        return req -> {
            log.info("Spring AI Tool Call -> getMonthlyReportFunction");
            CopilotChatResponse res = warehouseCopilotService.processChat(
                    CopilotChatRequest.builder().message("Tình hình nhập xuất tháng này thế nào? Đã chốt sổ chưa?").build()
            );
            return Map.of(
                    "replyText", res.getReplyText(),
                    "spokenText", res.getSpokenText(),
                    "actionData", res.getActionData() != null ? res.getActionData() : Map.of()
            );
        };
    }

    public record LowStockAlertRequest(
            @JsonPropertyDescription("Ngưỡng tồn kho tối thiểu cần cảnh báo, mặc định là 10")
            Integer threshold
    ) {}

    @Bean
    @Description("Cảnh báo các mặt hàng tồn kho dưới ngưỡng an toàn (sắp hết hàng)")
    public Function<LowStockAlertRequest, Object> getLowStockAlertFunction() {
        return req -> {
            log.info("Spring AI Tool Call -> getLowStockAlertFunction");
            CopilotChatResponse res = warehouseCopilotService.processChat(
                    CopilotChatRequest.builder().message("Những mặt hàng nào đang sắp hết?").build()
            );
            return Map.of(
                    "replyText", res.getReplyText(),
                    "spokenText", res.getSpokenText(),
                    "actionData", res.getActionData() != null ? res.getActionData() : Map.of()
            );
        };
    }

    public record SmartReorderRequest(
            @JsonProperty(required = true)
            @JsonPropertyDescription("Tên mặt hàng cần tính toán số lượng đặt hàng kinh tế EOQ, ví dụ: Chuột Logitech")
            String keyword
    ) {}

    @Bean
    @Description("Gợi ý số lượng đặt hàng kinh tế (EOQ) dựa vào tốc độ xuất kho trong 30 ngày qua và dự báo thời điểm hết hàng")
    public Function<SmartReorderRequest, Object> calculateSmartReorderFunction() {
        return req -> {
            log.info("Spring AI Tool Call -> calculateSmartReorderFunction for keyword: {}", req.keyword());
            CopilotChatResponse res = warehouseCopilotService.processChat(
                    CopilotChatRequest.builder().message("Gợi ý số lượng đặt hàng kinh tế cho " + req.keyword()).build()
            );
            return Map.of(
                    "replyText", res.getReplyText(),
                    "spokenText", res.getSpokenText(),
                    "actionData", res.getActionData() != null ? res.getActionData() : Map.of()
            );
        };
    }

    public record DraftGoodsIssueRequest(
            @JsonProperty(required = true)
            @JsonPropertyDescription("Tên khách hàng hoặc đơn vị tiếp nhận phiếu xuất, ví dụ: Viettel Post")
            String recipient,
            @JsonProperty(required = true)
            @JsonPropertyDescription("Mô tả danh sách sản phẩm và số lượng, ví dụ: 5 máy iPhone 15 và 10 sạc 20W")
            String itemsDescription
    ) {}

    @Bean
    @Description("Tự động điền dự thảo phiếu xuất kho với danh sách sản phẩm và kiểm tra tồn kho")
    public Function<DraftGoodsIssueRequest, Object> createDraftGoodsIssueFunction() {
        return req -> {
            log.info("Spring AI Tool Call -> createDraftGoodsIssueFunction for recipient: {}", req.recipient());
            CopilotChatResponse res = warehouseCopilotService.processChat(
                    CopilotChatRequest.builder().message(
                            "Tạo phiếu xuất cho khách " + req.recipient() + " gồm " + req.itemsDescription()
                    ).build()
            );
            return Map.of(
                    "replyText", res.getReplyText(),
                    "spokenText", res.getSpokenText(),
                    "actionData", res.getActionData() != null ? res.getActionData() : Map.of()
            );
        };
    }

    public record ProcessConflictRequest(
            @JsonPropertyDescription("Mã chứng từ xuất kho hoặc tháng cần kiểm tra, ví dụ: PXK-001 hoặc tháng 10")
            String context
    ) {}

    @Bean
    @Description("Kiểm tra nguyên nhân chặn xuất kho hoặc xung đột khóa sổ kỳ kho")
    public Function<ProcessConflictRequest, Object> checkProcessConflictFunction() {
        return req -> {
            log.info("Spring AI Tool Call -> checkProcessConflictFunction with context: {}", req.context());
            CopilotChatResponse res = warehouseCopilotService.processChat(
                    CopilotChatRequest.builder().message(
                            "Tại sao tôi không xuất được đơn " + (req.context() != null ? req.context() : "PXK-001")
                    ).build()
            );
            return Map.of(
                    "replyText", res.getReplyText(),
                    "spokenText", res.getSpokenText(),
                    "actionData", res.getActionData() != null ? res.getActionData() : Map.of()
            );
        };
    }
}
