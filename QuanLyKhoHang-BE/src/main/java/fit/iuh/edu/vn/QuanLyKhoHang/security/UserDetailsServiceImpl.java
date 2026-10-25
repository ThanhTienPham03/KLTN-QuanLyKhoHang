package fit.iuh.edu.vn.QuanLyKhoHang.security;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.EmployeeRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    private final EmployeeRepository employeeRepository;

    public UserDetailsServiceImpl(EmployeeRepository employeeRepository) {
        this.employeeRepository = employeeRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        String cleanUsername = username != null ? username.trim() : "";
        if ("admin".equalsIgnoreCase(cleanUsername)) {
            cleanUsername = "EMP001";
        } else if ("nhanvien".equalsIgnoreCase(cleanUsername)) {
            cleanUsername = "EMP002";
        }
        final String searchKey = cleanUsername;
        // Support finding by employeeCode or email
        return employeeRepository.findByEmployeeCode(searchKey)
                .or(() -> employeeRepository.findByEmail(searchKey.toLowerCase()))
                .orElseThrow(() -> new UsernameNotFoundException("Không tìm thấy nhân viên với mã hoặc email: " + username));
    }
}
