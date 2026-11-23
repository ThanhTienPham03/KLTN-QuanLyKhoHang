package fit.iuh.edu.vn.QuanLyKhoHang.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.ClosingStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "monthly_closings", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"closing_year", "closing_month"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class MonthlyClosing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "closing_id")
    private Long id;

    @Column(name = "closing_code", unique = true, nullable = false, length = 50)
    private String closingCode;

    @Column(name = "closing_month", nullable = false)
    private Integer closingMonth;

    @Column(name = "closing_year", nullable = false)
    private Integer closingYear;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "closed_by", nullable = true)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "passwordHash", "authorities"})
    private Employee closedBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private ClosingStatus status = ClosingStatus.CLOSED;

    @Column(name = "closed_at", nullable = false)
    private LocalDateTime closedAt;

    @Column(columnDefinition = "TEXT")
    private String note;

    @OneToMany(mappedBy = "monthlyClosing", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    @JsonIgnoreProperties({"monthlyClosing"})
    private List<MonthlyClosingDetail> details = new ArrayList<>();

    public List<MonthlyClosingDetail> getDetails() {
        if (!org.hibernate.Hibernate.isInitialized(details)) {
            return java.util.Collections.emptyList();
        }
        return details;
    }

    public void setDetails(List<MonthlyClosingDetail> details) {
        this.details = details;
    }

    @PrePersist
    protected void onCreate() {
        if (closedAt == null) {
            closedAt = LocalDateTime.now();
        }
    }

    @JsonProperty("month")
    public Integer getMonth() {
        return closingMonth;
    }

    @JsonProperty("year")
    public Integer getYear() {
        return closingYear;
    }

    @JsonProperty("locked")
    public boolean isLocked() {
        return status == ClosingStatus.CLOSED;
    }

    @JsonProperty("isLocked")
    public boolean getIsLocked() {
        return status == ClosingStatus.CLOSED;
    }

    @JsonProperty("lockedAt")
    public LocalDateTime getLockedAt() {
        return closedAt;
    }

    @JsonProperty("lockedBy")
    public String getLockedByName() {
        if (closedBy == null) return "Quản lý kho";
        try {
            return closedBy.getFullName() != null && !closedBy.getFullName().isEmpty()
                    ? closedBy.getFullName()
                    : closedBy.getUsername();
        } catch (Exception e) {
            return "Quản lý kho";
        }
    }
}
