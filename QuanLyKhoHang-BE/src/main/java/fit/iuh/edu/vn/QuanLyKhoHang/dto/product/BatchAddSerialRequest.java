package fit.iuh.edu.vn.QuanLyKhoHang.dto.product;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BatchAddSerialRequest {
    private Long productId;
    private String productCode;
    private List<String> serials;
}

