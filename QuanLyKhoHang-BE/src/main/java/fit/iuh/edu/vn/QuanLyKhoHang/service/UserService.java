package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.auth.ChangePasswordRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserRequest;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.user.UserResponse;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.User;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.Role;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.BadRequestException;
import fit.iuh.edu.vn.QuanLyKhoHang.exception.ResourceNotFoundException;
import fit.iuh.edu.vn.QuanLyKhoHang.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + id));
        return mapToResponse(user);
    }

    @Transactional
    public UserResponse createUser(UserRequest req, User currentUser) {
        String cleanUsername = req.getUsername().trim().toLowerCase();
        if (userRepository.existsByUsername(cleanUsername)) {
            throw new BadRequestException("Tên đăng nhập '" + cleanUsername + "' đã tồn tại!");
        }

        if (req.getEmail() != null && !req.getEmail().trim().isEmpty() && userRepository.existsByEmail(req.getEmail().trim())) {
            throw new BadRequestException("Email '" + req.getEmail().trim() + "' đã được sử dụng!");
        }

        String password = (req.getPassword() != null && !req.getPassword().trim().isEmpty())
                ? req.getPassword()
                : "123456";

        User user = User.builder()
                .username(cleanUsername)
                .password(passwordEncoder.encode(password))
                .fullName(req.getFullName().trim())
                .email(req.getEmail() != null ? req.getEmail().trim() : null)
                .role(req.getRole() != null ? req.getRole() : Role.NHAN_VIEN_KHO)
                .active(req.isActive())
                .build();

        User saved = userRepository.save(user);
        auditLogService.log(currentUser, "TAO_NGUOI_DUNG", "USER", saved.getId(),
                "Tạo người dùng mới: " + saved.getUsername() + " (" + saved.getRole() + ")");

        return mapToResponse(saved);
    }

    @Transactional
    public UserResponse updateUser(Long id, UserRequest req, User currentUser) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + id));

        String cleanUsername = req.getUsername().trim().toLowerCase();
        if (!user.getUsername().equalsIgnoreCase(cleanUsername) && userRepository.existsByUsername(cleanUsername)) {
            throw new BadRequestException("Tên đăng nhập '" + cleanUsername + "' đã tồn tại!");
        }

        user.setFullName(req.getFullName().trim());
        user.setEmail(req.getEmail() != null ? req.getEmail().trim() : null);
        user.setRole(req.getRole());
        user.setActive(req.isActive());

        if (req.getPassword() != null && !req.getPassword().trim().isEmpty()) {
            user.setPassword(passwordEncoder.encode(req.getPassword()));
        }

        User saved = userRepository.save(user);
        auditLogService.log(currentUser, "CAP_NHAT_NGUOI_DUNG", "USER", saved.getId(),
                "Cập nhật thông tin người dùng: " + saved.getUsername());

        return mapToResponse(saved);
    }

    @Transactional
    public void toggleActive(Long id, User currentUser) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + id));

        if (user.getId().equals(currentUser.getId())) {
            throw new BadRequestException("Không thể tự khóa tài khoản của chính mình!");
        }

        user.setActive(!user.isActive());
        userRepository.save(user);

        // isActive() trả trạng thái MỚI sau khi đảo
        boolean nowActive = user.isActive();
        String action = nowActive ? "MO_KHOA_TAI_KHOAN" : "KHOA_TAI_KHOAN";
        auditLogService.log(currentUser, action, "USER", user.getId(),
                (nowActive ? "Mở khóa" : "Khóa") + " tài khoản " + user.getUsername());
    }

    @Transactional
    public void changePassword(User currentUser, ChangePasswordRequest req) {
        if (!passwordEncoder.matches(req.getOldPassword(), currentUser.getPassword())) {
            throw new BadRequestException("Mật khẩu hiện tại không chính xác!");
        }

        currentUser.setPassword(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(currentUser);

        auditLogService.log(currentUser, "DOI_MAT_KHAU", "USER", currentUser.getId(),
                "Đổi mật khẩu tài khoản");
    }

    public UserResponse mapToResponse(User u) {
        return UserResponse.builder()
                .id(u.getId())
                .username(u.getUsername())
                .fullName(u.getFullName())
                .email(u.getEmail())
                .role(u.getRole())
                .active(u.isActive())
                .createdAt(u.getCreatedAt())
                .updatedAt(u.getUpdatedAt())
                .build();
    }
}
