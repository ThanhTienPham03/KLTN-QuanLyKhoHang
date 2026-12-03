package fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt;

import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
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
public class ReceiptRequest {

    @NotNull(message = "Loại phiếu không được để trống")
    private ReceiptType type;

    private Long supplierId;

    private String supplierName;

    private String recipient;

    private String note;

    @NotEmpty(message = "Danh sách sản phẩm không được để trống")
    @Valid
    @Builder.Default
    private List<ReceiptDetailRequest> details = new ArrayList<>();
}
