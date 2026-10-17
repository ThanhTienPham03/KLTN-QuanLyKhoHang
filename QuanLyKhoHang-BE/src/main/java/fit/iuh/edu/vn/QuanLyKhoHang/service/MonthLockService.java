package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthLock;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Receipt;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.User;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.MonthLockRepository;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.ReceiptRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class MonthLockService {

    private final MonthLockRepository monthLockRepository;
    private final ReceiptRepository receiptRepository;
    private final AuditLogService auditLogService;

    public MonthLockService(MonthLockRepository monthLockRepository, ReceiptRepository receiptRepository, AuditLogService auditLogService) {
        this.monthLockRepository = monthLockRepository;
        this.receiptRepository = receiptRepository;
        this.auditLogService = auditLogService;
    }

    public List<MonthLock> getAllLocks() {
        return monthLockRepository.findAllByOrderByYearDescMonthDesc();
    }

    public boolean isMonthLocked(int year, int month) {
        return monthLockRepository.existsByYearAndMonthAndLockedTrue(year, month);
    }

    @Transactional
    public MonthLock lockMonth(int year, int month, User currentUser) {
        if (month < 1 || month > 12) {
            throw new BadRequestException("Tháng phải từ 1 đến 12");
        }

        MonthLock lock = monthLockRepository.findByYearAndMonth(year, month)
                .orElse(MonthLock.builder()
                        .year(year)
                        .month(month)
                        .build());

        lock.setLocked(true);
        lock.setLockedBy(currentUser);
        lock.setLockedAt(LocalDateTime.now());
        MonthLock saved = monthLockRepository.save(lock);

        List<Receipt> receipts = receiptRepository.findByYearAndMonth(year, month);
        for (Receipt r : receipts) {
            r.setMonthLocked(true);
        }
        receiptRepository.saveAll(receipts);

        auditLogService.log(currentUser, "CHOT_SO_THANG", "MONTH_LOCK", saved.getId(),
                "Chốt sổ kho tháng " + month + "/" + year);

        return saved;
    }

    @Transactional
    public MonthLock unlockMonth(int year, int month, User currentUser) {
        MonthLock lock = monthLockRepository.findByYearAndMonth(year, month)
                .orElseThrow(() -> new BadRequestException("Tháng " + month + "/" + year + " chưa được chốt"));

        lock.setLocked(false);
        MonthLock saved = monthLockRepository.save(lock);

        List<Receipt> receipts = receiptRepository.findByYearAndMonth(year, month);
        for (Receipt r : receipts) {
            r.setMonthLocked(false);
        }
        receiptRepository.saveAll(receipts);

        auditLogService.log(currentUser, "MO_SO_THANG", "MONTH_LOCK", saved.getId(),
                "Mở sổ kho tháng " + month + "/" + year);

        return saved;
    }
}
