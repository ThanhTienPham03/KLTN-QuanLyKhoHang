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
public class CopilotChatResponse {
    private String replyText;
    private String spokenText;
    private String actionType;
    private Object actionData;
    private List<CopilotToolExecution> toolExecutions;
    private List<String> suggestions;
}
