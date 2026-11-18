package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.MonthlyClosing;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class MonthLockService {

    private final MonthlyClosingService monthlyClosingService;

    public MonthLockService(MonthlyClosingService monthlyClosingService) {
        this.monthlyClosingService = monthlyClosingService;
    }

    public List<MonthlyClosing> getAllLocks() {
        return monthlyClosingService.getAllClosings();
    }

    public boolean isMonthLocked(int year, int month) {
        return monthlyClosingService.isMonthClosed(year, month);
    }

    @Transactional
    public MonthlyClosing lockMonth(int year, int month, Employee currentUser) {
        if (month < 1 || month > 12) {
            throw new BadRequestException("Tháng phải từ 1 đến 12");
        }
        return monthlyClosingService.closeMonth(year, month, "Chốt sổ kỳ kho tháng " + month + "/" + year, currentUser);
    }

    @Transactional
    public void unlockMonth(int year, int month, Employee currentUser) {
        if (month < 1 || month > 12) {
            throw new BadRequestException("Tháng phải từ 1 đến 12");
        }
        monthlyClosingService.unlockMonth(year, month, currentUser);
    }
}
