package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.BatchAddSerialRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.product.SerialTraceResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.*;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ImeiStatus;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.InventoryTransactionRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.ProductRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.ProductSerialRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ProductSerialService {

    private final ProductSerialRepository productSerialRepository;
    private final ProductRepository productRepository;
    private final InventoryTransactionRepository inventoryTransactionRepository;

    public ProductSerialService(ProductSerialRepository productSerialRepository,
                                ProductRepository productRepository,
                                InventoryTransactionRepository inventoryTransactionRepository) {
        this.productSerialRepository = productSerialRepository;
        this.productRepository = productRepository;
        this.inventoryTransactionRepository = inventoryTransactionRepository;
    }

    public List<String> getAvailableSerials(Long productId) {
        return productSerialRepository.findInStockByProductId(productId).stream()
                .map(ProductSerial::getSerialNumber)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProductSerial getBySerialNumber(String serialNumber) {
        ProductSerial ps = productSerialRepository.findBySerialNumber(serialNumber.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Serial: " + serialNumber));
        if (ps.getProduct() != null) {
            ps.getProduct().getProductCode();
        }
        return ps;
    }

    @Transactional(readOnly = true)
    public SerialTraceResponse getSerialTrace(String serialNumber) {
        ProductSerial ps = productSerialRepository.findBySerialNumberWithTrace(serialNumber.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã Serial/IMEI trong hệ thống kho: " + serialNumber));

        Product p = ps.getProduct();
        GoodsReceiptDetail rd = ps.getReceiptDetail();
        GoodsReceipt gr = rd != null ? rd.getGoodsReceipt() : null;
        Supplier sup = gr != null ? gr.getSupplier() : null;
        GoodsIssueDetail id = ps.getIssueDetail();
        GoodsIssue gi = id != null ? id.getGoodsIssue() : null;

        List<InventoryTransaction> transactions = inventoryTransactionRepository.findBySerialIdOrderByDate(ps.getId());
        List<SerialTraceResponse.TransactionItem> historyItems = transactions.stream()
                .map(it -> SerialTraceResponse.TransactionItem.builder()
                        .transactionType(it.getTransactionType() != null ? it.getTransactionType().name() : "UNKNOWN")
                        .transactionDate(it.getTransactionDate())
                        .employeeName(it.getEmployee() != null ? it.getEmployee().getFullName() : null)
                        .referenceCode(it.getReferenceCode())
                        .quantityChange(it.getQuantityChange())
                        .build())
                .collect(Collectors.toList());

        return SerialTraceResponse.builder()
                .serialId(ps.getId())
                .serialNumber(ps.getSerialNumber())
                .barcode(ps.getBarcode())
                .status(ps.getStatus())
                .createdAt(ps.getCreatedAt())
                // Product Info
                .productId(p != null ? p.getId() : null)
                .productCode(p != null ? p.getProductCode() : null)
                .productName(p != null ? p.getProductName() : null)
                .categoryName(p != null && p.getCategory() != null ? p.getCategory().getCategoryName() : null)
                .unitPrice(p != null ? p.getUnitPrice() : null)
                // Supplier Info (100% Nguồn gốc Nhà cung cấp)
                .supplierId(sup != null ? sup.getId() : null)
                .supplierCode(sup != null ? sup.getSupplierCode() : null)
                .supplierName(sup != null ? sup.getSupplierName() : "Không xác định")
                .supplierPhone(sup != null ? sup.getPhone() : null)
                .supplierEmail(sup != null ? sup.getEmail() : null)
                .supplierAddress(sup != null ? sup.getAddress() : null)
                // Goods Receipt Info
                .receiptId(gr != null ? gr.getId() : null)
                .receiptCode(gr != null ? gr.getReceiptCode() : null)
                .receiptDate(gr != null ? gr.getReceiptDate() : null)
                .receiptCreatedBy(gr != null && gr.getCreatedBy() != null ? gr.getCreatedBy().getFullName() : null)
                .receiptConfirmedBy(gr != null && gr.getConfirmedBy() != null ? gr.getConfirmedBy().getFullName() : null)
                .importUnitCost(rd != null ? rd.getUnitCost() : null)
                .receiptNote(gr != null ? gr.getNote() : null)
                // Goods Issue Info
                .issueId(gi != null ? gi.getId() : null)
                .issueCode(gi != null ? gi.getIssueCode() : null)
                .issueDate(gi != null ? gi.getIssueDate() : null)
                .recipient(gi != null ? gi.getRecipient() : null)
                .issueCreatedBy(gi != null && gi.getCreatedBy() != null ? gi.getCreatedBy().getFullName() : null)
                .issueConfirmedBy(gi != null && gi.getConfirmedBy() != null ? gi.getConfirmedBy().getFullName() : null)
                .issueNote(gi != null ? gi.getNote() : null)
                // History
                .history(historyItems)
                .build();
    }

    @Transactional(readOnly = true)
    public List<ProductSerial> getSerialsByProduct(Long productId, ImeiStatus status) {
        List<ProductSerial> list = (status != null)
                ? productSerialRepository.findByProductIdAndStatus(productId, status)
                : productSerialRepository.findByProductId(productId);
        list.forEach(ps -> {
            if (ps.getProduct() != null) {
                ps.getProduct().getProductCode();
            }
        });
        return list;
    }
    @Transactional
    public List<ProductSerial> batchAddSerials(BatchAddSerialRequest req) {
        Product product = null;
        if (req.getProductId() != null) {
            product = productRepository.findById(req.getProductId()).orElse(null);
        }
        if (product == null && req.getProductCode() != null) {
            product = productRepository.findByProductCode(req.getProductCode()).orElse(null);
        }
        if (product == null) {
            throw new ResourceNotFoundException("Không tìm thấy sản phẩm để nạp mã Serial/IMEI!");
        }
        product.getProductCode();

        List<ProductSerial> newSerials = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        if (req.getSerials() != null) {
            Set<String> seen = new HashSet<>();
            for (String s : req.getSerials()) {
                if (s == null) continue;
                String clean = s.trim().toUpperCase();
                if (clean.isEmpty() || !seen.add(clean)) continue;
                if (productSerialRepository.existsBySerialNumber(clean)) {
                    continue; // bỏ qua nếu mã đã tồn tại
                }
                ProductSerial ps = ProductSerial.builder()
                        .product(product)
                        .serialNumber(clean)
                        .barcode(clean)
                        .status(ImeiStatus.IN_STOCK)
                        .createdAt(now)
                        .build();
                newSerials.add(ps);
            }
        }

        // Không cho phép nạp bổ sung vượt quá tồn kho hiện tại (phải lập phiếu nhập kho để tăng tồn)
        long inStockCount = productSerialRepository.countByProductIdAndStatus(product.getId(), ImeiStatus.IN_STOCK);
        int currentStock = product.getStock() != null ? product.getStock() : 0;
        if (inStockCount + newSerials.size() > currentStock) {
            throw new BadRequestException("Số lượng Serial/IMEI nạp bổ sung vượt quá tồn kho hiện tại (" + currentStock
                    + "). Vui lòng lập phiếu nhập kho để tăng tồn!");
        }

        return productSerialRepository.saveAll(newSerials);
    }
}
