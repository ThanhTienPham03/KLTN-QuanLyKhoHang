package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.QrLookupResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.ProductResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.SerialTraceResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.receipt.ReceiptResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ReceiptType;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.DashboardStatsDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ReportService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ProductSerialService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ProductService;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ReceiptService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "7. Quét Mã QR Tra Cứu Thông Minh (Universal QR Lookup)", description = "API giải mã QR Code tức thì để hiển thị chi tiết Phiếu Nhập Kho, Phiếu Xuất Kho, Sản Phẩm hoặc Serial/IMEI")
@RestController
@RequestMapping("/qr")
@RequiredArgsConstructor
@Slf4j
public class QrController {

    private final ReceiptService receiptService;
    private final ProductService productService;
    private final ProductSerialService productSerialService;
    private final ReportService reportService;
    private final ObjectMapper objectMapper;

    @Operation(summary = "Lấy các chỉ số thống kê Dashboard đồng bộ cho Mobile app")
    @GetMapping("/dashboard-stats")
    public ResponseEntity<ApiResponse<DashboardStatsDTO>> getDashboardStats() {
        return ResponseEntity.ok(ApiResponse.ok("Lấy dữ liệu thống kê dashboard thành công", reportService.getDashboardStats()));
    }

    @Operation(summary = "Tra cứu thông tin chi tiết qua mã quét QR / Barcode",
               description = "Hỗ trợ tự động nhận diện: 1. Phiếu Nhập (PNK / RECEIPT:...), 2. Phiếu Xuất (PXK / ISSUE:...), 3. Sản Phẩm (PRODUCT:... / SKU / Barcode), 4. Serial/IMEI (SERIAL:...)")
    @GetMapping("/lookup")
    public ResponseEntity<ApiResponse<QrLookupResponse>> lookup(@RequestParam String code) {
        if (code == null || code.trim().isEmpty()) {
            throw new BadRequestException("Nội dung mã QR quét được không được để trống");
        }

        String rawCode = code.trim();
        String parsedType = null;
        String parsedTarget = rawCode;

        // 1. Kiểm tra nếu mã QR là JSON (ví dụ {"type": "RECEIPT", "code": "PNK-01"} hoặc kiện NCC)
        if (rawCode.startsWith("{") && rawCode.endsWith("}")) {
            try {
                JsonNode jsonNode = objectMapper.readTree(rawCode);
                if (jsonNode.has("type") && jsonNode.has("code")) {
                    parsedType = jsonNode.get("type").asText().toUpperCase();
                    parsedTarget = jsonNode.get("code").asText().trim();
                } else if (jsonNode.has("targetType") && jsonNode.has("code")) {
                    parsedType = jsonNode.get("targetType").asText().toUpperCase();
                    parsedTarget = jsonNode.get("code").asText().trim();
                } else if (jsonNode.has("poCode") || jsonNode.has("nccCode")) {
                    // QR kiện hàng NCC
                    parsedType = "DELIVERY_PACKAGE";
                    parsedTarget = jsonNode.has("poCode") ? jsonNode.get("poCode").asText() : rawCode;
                }
            } catch (Exception e) {
                log.warn("Không thể parse JSON từ mã QR: {}", e.getMessage());
            }
        }

        // 2. Kiểm tra nếu mã chứa prefix quy ước (RECEIPT:, ISSUE:, PRODUCT:, SERIAL:, IMEI:)
        if (parsedType == null) {
            String upper = rawCode.toUpperCase();
            if (upper.startsWith("RECEIPT:") || upper.startsWith("PNK:")) {
                parsedType = "RECEIPT";
                parsedTarget = rawCode.substring(rawCode.indexOf(':') + 1).trim();
            } else if (upper.startsWith("ISSUE:") || upper.startsWith("PXK:")) {
                parsedType = "ISSUE";
                parsedTarget = rawCode.substring(rawCode.indexOf(':') + 1).trim();
            } else if (upper.startsWith("PRODUCT:") || upper.startsWith("SP:")) {
                parsedType = "PRODUCT";
                parsedTarget = rawCode.substring(rawCode.indexOf(':') + 1).trim();
            } else if (upper.startsWith("SERIAL:") || upper.startsWith("IMEI:")) {
                parsedType = "SERIAL";
                parsedTarget = rawCode.substring(rawCode.indexOf(':') + 1).trim();
            }
        }

        // 3. Xử lý theo parsedType (hoặc tự động suy đoán dựa vào định dạng mã)
        QrLookupResponse response = resolveQr(parsedType, parsedTarget, rawCode);
        return ResponseEntity.ok(ApiResponse.ok("Tra cứu mã QR thành công", response));
    }

    private QrLookupResponse resolveQr(String parsedType, String targetCode, String rawCode) {
        String clean = targetCode.trim();

        // 3A. Trường hợp loại Phiếu Nhập
        if ("RECEIPT".equalsIgnoreCase(parsedType) || (parsedType == null && isReceiptCode(clean))) {
            try {
                ReceiptResponse receipt = receiptService.getReceiptByIdOrCode(clean, ReceiptType.NHAP_KHO);
                return QrLookupResponse.builder()
                        .targetType("RECEIPT")
                        .rawCode(rawCode)
                        .code(receipt.getCode())
                        .title("Phiếu Nhập Kho #" + receipt.getCode())
                        .subtitle(receipt.getSupplierName() != null ? receipt.getSupplierName() : "Nhập kho thiết bị")
                        .status(receipt.getStatus() != null ? receipt.getStatus().name() : "")
                        .details(receipt)
                        .build();
            } catch (ResourceNotFoundException e) {
                if ("RECEIPT".equalsIgnoreCase(parsedType)) throw e;
                // Nếu là suy đoán, tiếp tục thử các loại khác
            }
        }

        // 3B. Trường hợp loại Phiếu Xuất
        if ("ISSUE".equalsIgnoreCase(parsedType) || (parsedType == null && isIssueCode(clean))) {
            try {
                ReceiptResponse issue = receiptService.getReceiptByIdOrCode(clean, ReceiptType.XUAT_KHO);
                return QrLookupResponse.builder()
                        .targetType("ISSUE")
                        .rawCode(rawCode)
                        .code(issue.getCode())
                        .title("Phiếu Xuất Kho #" + issue.getCode())
                        .subtitle(issue.getNote() != null ? issue.getNote() : "Xuất kho thiết bị")
                        .status(issue.getStatus() != null ? issue.getStatus().name() : "")
                        .details(issue)
                        .build();
            } catch (ResourceNotFoundException e) {
                if ("ISSUE".equalsIgnoreCase(parsedType)) throw e;
            }
        }

        // 3C. Trường hợp Sản Phẩm
        if ("PRODUCT".equalsIgnoreCase(parsedType)) {
            return buildProductLookup(clean, rawCode);
        }

        // 3D. Trường hợp Serial/IMEI
        if ("SERIAL".equalsIgnoreCase(parsedType)) {
            return buildSerialLookup(clean, rawCode);
        }

        // 3E. Tự động suy đoán nếu chưa có Type: Thử Product -> Thử Serial/IMEI -> Thử Receipt
        try {
            return buildProductLookup(clean, rawCode);
        } catch (Exception eProd) {
            try {
                return buildSerialLookup(clean, rawCode);
            } catch (Exception eSerial) {
                try {
                    ReceiptResponse r = receiptService.getReceiptByIdOrCode(clean, null);
                    String type = r.getType() == ReceiptType.XUAT_KHO ? "ISSUE" : "RECEIPT";
                    return QrLookupResponse.builder()
                            .targetType(type)
                            .rawCode(rawCode)
                            .code(r.getCode())
                            .title((type.equals("ISSUE") ? "Phiếu Xuất Kho #" : "Phiếu Nhập Kho #") + r.getCode())
                            .subtitle(r.getSupplierName() != null ? r.getSupplierName() : "Chứng từ kho")
                            .status(r.getStatus() != null ? r.getStatus().name() : "")
                            .details(r)
                            .build();
                } catch (Exception eReceipt) {
                    throw new ResourceNotFoundException("Không tìm thấy thông tin phù hợp cho mã quét: " + rawCode);
                }
            }
        }
    }

    private QrLookupResponse buildProductLookup(String clean, String rawCode) {
        ProductResponse prod = productService.getProductByCodeOrBarcode(clean);
        List<String> availableSerials = null;
        try {
            availableSerials = productSerialService.getAvailableSerials(prod.getId());
        } catch (Exception ignored) {}

        return QrLookupResponse.builder()
                .targetType("PRODUCT")
                .rawCode(rawCode)
                .code(prod.getSku())
                .title(prod.getName())
                .subtitle("Mã SKU: " + prod.getSku() + " | Danh mục: " + (prod.getCategoryName() != null ? prod.getCategoryName() : "Điện tử"))
                .status(prod.getStatus() != null ? prod.getStatus().name() : "")
                .details(prod)
                .availableSerials(availableSerials)
                .build();
    }

    private QrLookupResponse buildSerialLookup(String clean, String rawCode) {
        SerialTraceResponse trace = productSerialService.getSerialTrace(clean);
        return QrLookupResponse.builder()
                .targetType("SERIAL")
                .rawCode(rawCode)
                .code(trace.getSerialNumber())
                .title("Serial/IMEI: " + trace.getSerialNumber())
                .subtitle(trace.getProductName() + " (NCC: " + (trace.getSupplierName() != null ? trace.getSupplierName() : "Kho") + ")")
                .status(trace.getStatus() != null ? trace.getStatus().name() : "")
                .details(trace)
                .build();
    }

    private boolean isReceiptCode(String code) {
        String upper = code.toUpperCase();
        return upper.startsWith("PNK") || upper.startsWith("PN-") || upper.startsWith("REC-");
    }

    private boolean isIssueCode(String code) {
        String upper = code.toUpperCase();
        return upper.startsWith("PXK") || upper.startsWith("PX-") || upper.startsWith("ISS-") || upper.startsWith("EXP-");
    }
}

