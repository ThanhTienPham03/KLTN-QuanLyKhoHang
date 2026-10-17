package fit.iuh.edu.vn.QuanLyKhoHang.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ChangePasswordRequest {
    @NotBlank(message = "Mật khẩu cũ không được để trống")
    private String oldPassword;

    @NotBlank(message = "Mật khẩu mới không được để trống")
    @Size(min = 6, message = "Mật khẩu mới phải có ít nhất 6 ký tự")
    private String newPassword;

    public ChangePasswordRequest() {}

    public ChangePasswordRequest(String oldPassword, String newPassword) {
        this.oldPassword = oldPassword;
        this.newPassword = newPassword;
    }

    public String getOldPassword() { return oldPassword; }
    public void setOldPassword(String oldPassword) { this.oldPassword = oldPassword; }
    public String getNewPassword() { return newPassword; }
    public void setNewPassword(String newPassword) { this.newPassword = newPassword; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private String oldPassword;
        private String newPassword;

        public Builder oldPassword(String oldPassword) { this.oldPassword = oldPassword; return this; }
        public Builder newPassword(String newPassword) { this.newPassword = newPassword; return this; }

        public ChangePasswordRequest build() {
            return new ChangePasswordRequest(oldPassword, newPassword);
        }
    }
}
