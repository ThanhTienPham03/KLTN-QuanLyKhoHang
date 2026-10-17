package fit.iuh.edu.vn.QuanLyKhoHang.dto.supplier;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;

public class SupplierDTO {
    private Long id;
    private String code;

    @NotBlank(message = "Tên nhà cung cấp không được để trống")
    private String name;

    private String phone;
    private String address;
    private String email;
    private String taxCode;
    private boolean active = true;
    private LocalDateTime createdAt;

    public SupplierDTO() {}

    public SupplierDTO(Long id, String code, String name, String phone, String address, String email, String taxCode, boolean active, LocalDateTime createdAt) {
        this.id = id;
        this.code = code;
        this.name = name;
        this.phone = phone;
        this.address = address;
        this.email = email;
        this.taxCode = taxCode;
        this.active = active;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getTaxCode() { return taxCode; }
    public void setTaxCode(String taxCode) { this.taxCode = taxCode; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long id;
        private String code;
        private String name;
        private String phone;
        private String address;
        private String email;
        private String taxCode;
        private boolean active = true;
        private LocalDateTime createdAt;

        public Builder id(Long id) { this.id = id; return this; }
        public Builder code(String code) { this.code = code; return this; }
        public Builder name(String name) { this.name = name; return this; }
        public Builder phone(String phone) { this.phone = phone; return this; }
        public Builder address(String address) { this.address = address; return this; }
        public Builder email(String email) { this.email = email; return this; }
        public Builder taxCode(String taxCode) { this.taxCode = taxCode; return this; }
        public Builder active(boolean active) { this.active = active; return this; }
        public Builder createdAt(LocalDateTime createdAt) { this.createdAt = createdAt; return this; }

        public SupplierDTO build() {
            return new SupplierDTO(id, code, name, phone, address, email, taxCode, active, createdAt);
        }
    }
}
