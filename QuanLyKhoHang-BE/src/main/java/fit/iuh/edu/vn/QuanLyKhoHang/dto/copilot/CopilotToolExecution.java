package fit.iuh.edu.vn.QuanLyKhoHang.dto.copilot;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CopilotToolExecution {
    private String toolName;
    private Map<String, Object> arguments;
    private String summary;
    private boolean success;
}
