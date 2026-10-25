package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GoodsIssueRequest {

    @NotBlank(message = "Người nhận / Đơn vị nhận không được để trống")
    private String recipient;

    private String note;

    @NotEmpty(message = "Danh sách chi tiết xuất kho không được để trống")
    @Valid
    @Builder.Default
    private List<ReceiptDetailRequest> details = new ArrayList<>();
}
