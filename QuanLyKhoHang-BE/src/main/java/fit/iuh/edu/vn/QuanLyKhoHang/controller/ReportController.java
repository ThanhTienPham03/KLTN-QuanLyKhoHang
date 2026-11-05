package fit.iuh.edu.vn.QuanLyKhoHang.controller;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.common.ApiResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.DashboardStatsDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.report.InventoryReportDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "11. Báo cáo & Thống kê (Reports)", description = "Chỉ số tổng quan Dashboard, thống kê xuất nhập tồn và đối soát hàng tồn")
@RestController
@RequestMapping("/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @Operation(summary = "Lấy các chỉ số thống kê Dashboard tổng quan (Tổng tồn, Tổng giá trị kho, Phiếu chờ duyệt...)")
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<DashboardStatsDTO>> getDashboardStats() {
        return ResponseEntity.ok(ApiResponse.ok(reportService.getDashboardStats()));
    }

    @Operation(summary = "Lấy báo cáo tổng hợp xuất nhập tồn theo sản phẩm")
    @GetMapping("/inventory")
    public ResponseEntity<ApiResponse<List<InventoryReportDTO>>> getInventoryReport() {
        return ResponseEntity.ok(ApiResponse.ok(reportService.getInventoryReport()));
    }
}
