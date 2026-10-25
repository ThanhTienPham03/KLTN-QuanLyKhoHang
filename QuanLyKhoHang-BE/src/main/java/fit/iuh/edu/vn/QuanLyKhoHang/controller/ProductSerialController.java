package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.ProductSerial;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ProductSerialService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/product-serials", "/imeis"})
public class ProductSerialController {

    private final ProductSerialService productSerialService;

    public ProductSerialController(ProductSerialService productSerialService) {
        this.productSerialService = productSerialService;
    }

    @GetMapping("/available/{productId}")
    public ResponseEntity<ApiResponse<List<String>>> getAvailableSerials(@PathVariable Long productId) {
        List<String> list = productSerialService.getAvailableSerials(productId);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách Serial sẵn sàng thành công", list));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<ProductSerial>> getBySerialNumber(@RequestParam String serial) {
        ProductSerial ps = productSerialService.getBySerialNumber(serial);
        return ResponseEntity.ok(ApiResponse.success("Tìm thấy thông tin Serial", ps));
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<ApiResponse<List<ProductSerial>>> getSerialsByProduct(
            @PathVariable Long productId,
            @RequestParam(required = false) ImeiStatus status) {
        List<ProductSerial> list = productSerialService.getSerialsByProduct(productId, status);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách Serial theo sản phẩm thành công", list));
    }
}
