package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.supplier.SupplierDTO;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Supplier;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.SupplierRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class SupplierService {

    private final SupplierRepository supplierRepository;

    public SupplierService(SupplierRepository supplierRepository) {
        this.supplierRepository = supplierRepository;
    }

    public List<SupplierDTO> getAllSuppliers(Boolean activeOnly) {
        List<Supplier> suppliers = (activeOnly != null && activeOnly)
                ? supplierRepository.findByActiveTrue()
                : supplierRepository.findAll();
        return suppliers.stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    public SupplierDTO getSupplierById(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp với ID: " + id));
        return mapToDTO(supplier);
    }

    @Transactional
    public SupplierDTO createSupplier(SupplierDTO dto) {
        String code = dto.getCode();
        if (code == null || code.trim().isEmpty()) {
            code = generateSupplierCode();
        } else {
            code = code.trim().toUpperCase();
            if (supplierRepository.existsBySupplierCode(code)) {
                throw new BadRequestException("Mã nhà cung cấp '" + code + "' đã tồn tại");
            }
        }

        Supplier supplier = Supplier.builder()
                .supplierCode(code)
                .supplierName(dto.getName().trim())
                .phone(dto.getPhone())
                .address(dto.getAddress())
                .email(dto.getEmail())
                .taxCode(dto.getTaxCode())
                .active(dto.isActive())
                .build();

        return mapToDTO(supplierRepository.save(supplier));
    }

    @Transactional
    public SupplierDTO updateSupplier(Long id, SupplierDTO dto) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp với ID: " + id));

        supplier.setSupplierName(dto.getName().trim());
        supplier.setPhone(dto.getPhone());
        supplier.setAddress(dto.getAddress());
        supplier.setEmail(dto.getEmail());
        supplier.setTaxCode(dto.getTaxCode());
        supplier.setActive(dto.isActive());

        return mapToDTO(supplierRepository.save(supplier));
    }

    @Transactional
    public void deleteSupplier(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp với ID: " + id));
        supplier.setActive(false);
        supplierRepository.save(supplier);
    }

    private String generateSupplierCode() {
        long count = supplierRepository.count() + 1;
        return String.format("NCC-%03d", count);
    }

    private SupplierDTO mapToDTO(Supplier s) {
        return SupplierDTO.builder()
                .id(s.getId())
                .code(s.getSupplierCode())
                .name(s.getSupplierName())
                .phone(s.getPhone())
                .address(s.getAddress())
                .email(s.getEmail())
                .taxCode(s.getTaxCode())
                .active(s.isActive())
                .createdAt(s.getCreatedAt())
                .build();
    }
}
