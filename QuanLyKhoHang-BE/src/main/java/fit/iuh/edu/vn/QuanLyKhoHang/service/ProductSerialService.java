package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.ProductSerial;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.ProductSerialRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ProductSerialService {

    private final ProductSerialRepository productSerialRepository;

    public ProductSerialService(ProductSerialRepository productSerialRepository) {
        this.productSerialRepository = productSerialRepository;
    }

    public List<String> getAvailableSerials(Long productId) {
        return productSerialRepository.findInStockByProductId(productId).stream()
                .map(ProductSerial::getSerialNumber)
                .collect(Collectors.toList());
    }

    public ProductSerial getBySerialNumber(String serialNumber) {
        return productSerialRepository.findBySerialNumber(serialNumber.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Serial: " + serialNumber));
    }

    public List<ProductSerial> getSerialsByProduct(Long productId, ImeiStatus status) {
        if (status != null) {
            return productSerialRepository.findByProductIdAndStatus(productId, status);
        }
        return productSerialRepository.findByProductId(productId);
    }
}
