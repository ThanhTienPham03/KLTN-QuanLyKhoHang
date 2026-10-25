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
        String cleanUsername = username.trim();
        // Support finding by employeeCode or email
        return employeeRepository.findByEmployeeCode(cleanUsername)
                .or(() -> employeeRepository.findByEmail(cleanUsername.toLowerCase()))
                .orElseThrow(() -> new UsernameNotFoundException("Không tìm thấy nhân viên với mã hoặc email: " + username));
    }
}
