package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GoodsReceiptRequest {

    @NotNull(message = "Nhà cung cấp không được để trống")
    private Long supplierId;

    private String note;

    @NotEmpty(message = "Danh sách chi tiết nhập kho không được để trống")
    @Valid
    @Builder.Default
    private List<ReceiptDetailRequest> details = new ArrayList<>();
}
