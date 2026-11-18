package fit.iuh.edu.vn.QuanLyKhoHang.dto.common;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QrLookupResponse {
    /**
     * Loại đối tượng quét được: "RECEIPT" (Phiếu Nhập), "ISSUE" (Phiếu Xuất), "PRODUCT" (Sản Phẩm), "SERIAL" (IMEI/Serial)
     */
    private String targetType;
    private String rawCode;
    private String code;
    private String title;
    private String subtitle;
    private String status;
    private Object details;
    private List<String> availableSerials;
}

