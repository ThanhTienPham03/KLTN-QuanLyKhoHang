package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.BatchAddSerialRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.SerialTraceResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.ProductSerial;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ProductSerialService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "4. Quản lý & Truy vết Serial/IMEI", description = "Truy vết nguồn gốc vòng đời thiết bị điện tử, tìm kiếm và kiểm tra trạng thái Serial/IMEI")
@RestController
@RequestMapping({"/product-serials", "/imeis", "/serials"})
public class ProductSerialController {

    private final ProductSerialService productSerialService;

    public ProductSerialController(ProductSerialService productSerialService) {
        this.productSerialService = productSerialService;
    }

    @Operation(summary = "Lấy danh sách Serial sẵn sàng xuất kho của một sản phẩm (IN_STOCK)")
    @GetMapping("/available/{productId}")
    public ResponseEntity<ApiResponse<List<String>>> getAvailableSerials(@PathVariable Long productId) {
        List<String> list = productSerialService.getAvailableSerials(productId);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách Serial sẵn sàng thành công", list));
    }

    @Operation(summary = "Tìm kiếm thông tin thực thể Serial theo mã")
    @GetMapping("/search")
    public ResponseEntity<ApiResponse<ProductSerial>> getBySerialNumber(@RequestParam String serial) {
        ProductSerial ps = productSerialService.getBySerialNumber(serial);
        return ResponseEntity.ok(ApiResponse.success("Tìm thấy thông tin Serial", ps));
    }

    @Operation(summary = "Truy vết 100% vòng đời Serial/IMEI qua PathVariable", description = "Trả về thông tin sản phẩm, Nhà cung cấp nguồn gốc, Phiếu nhập, Phiếu xuất và toàn bộ lịch sử Thẻ kho của thiết bị")
    @GetMapping("/trace/{serial}")
    public ResponseEntity<ApiResponse<SerialTraceResponse>> getSerialTrace(@PathVariable String serial) {
        SerialTraceResponse trace = productSerialService.getSerialTrace(serial);
        return ResponseEntity.ok(ApiResponse.success("Truy vết nguồn gốc Serial/IMEI thành công", trace));
    }

    @Operation(summary = "Truy vết 100% vòng đời Serial/IMEI qua RequestParam")
    @GetMapping("/trace")
    public ResponseEntity<ApiResponse<SerialTraceResponse>> getSerialTraceParam(@RequestParam String serial) {
        SerialTraceResponse trace = productSerialService.getSerialTrace(serial);
        return ResponseEntity.ok(ApiResponse.success("Truy vết nguồn gốc Serial/IMEI thành công", trace));
    }

    @Operation(summary = "Lấy danh sách Serial theo ID sản phẩm và trạng thái kho")
    @GetMapping("/product/{productId}")
    public ResponseEntity<ApiResponse<List<ProductSerial>>> getSerialsByProduct(
            @PathVariable Long productId,
            @RequestParam(required = false) ImeiStatus status) {
        List<ProductSerial> list = productSerialService.getSerialsByProduct(productId, status);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách Serial theo sản phẩm thành công", list));
    }
    @Operation(summary = "Nạp bổ sung danh sách mã Serial/IMEI cho sản phẩm vào kho")
    @PostMapping("/batch-add")
    @PreAuthorize("hasAnyRole('QUAN_LY_KHO', 'NHAN_VIEN_KHO')")
    public ResponseEntity<ApiResponse<List<ProductSerial>>> batchAddSerials(@RequestBody BatchAddSerialRequest req) {
        List<ProductSerial> result = productSerialService.batchAddSerials(req);
        return ResponseEntity.ok(ApiResponse.success("Nạp bổ sung mã Serial/IMEI thành công", result));
    }
}
