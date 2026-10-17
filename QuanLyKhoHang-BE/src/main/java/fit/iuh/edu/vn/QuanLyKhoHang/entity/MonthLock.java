package fit.iuh.edu.vn.QuanLyKhoHang.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "month_locks",
       uniqueConstraints = @UniqueConstraint(columnNames = {"year", "month"}))
public class MonthLock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Integer year;

    @Column(nullable = false)
    private Integer month;

    @Column(nullable = false)
    private boolean locked = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "locked_by")
    private User lockedBy;

    private LocalDateTime lockedAt;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    public MonthLock() {}

    public MonthLock(Long id, Integer year, Integer month, boolean locked, User lockedBy, LocalDateTime lockedAt, LocalDateTime createdAt) {
        this.id = id;
        this.year = year;
        this.month = month;
        this.locked = locked;
        this.lockedBy = lockedBy;
        this.lockedAt = lockedAt;
        this.createdAt = createdAt;
    }

    @PrePersist
    protected void onCreate() { createdAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Integer getYear() { return year; }
    public void setYear(Integer year) { this.year = year; }
    public Integer getMonth() { return month; }
    public void setMonth(Integer month) { this.month = month; }
    public boolean isLocked() { return locked; }
    public void setLocked(boolean locked) { this.locked = locked; }
    public User getLockedBy() { return lockedBy; }
    public void setLockedBy(User lockedBy) { this.lockedBy = lockedBy; }
    public LocalDateTime getLockedAt() { return lockedAt; }
    public void setLockedAt(LocalDateTime lockedAt) { this.lockedAt = lockedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long id;
        private Integer year;
        private Integer month;
        private boolean locked = false;
        private User lockedBy;
        private LocalDateTime lockedAt;
        private LocalDateTime createdAt;

        public Builder id(Long id) { this.id = id; return this; }
        public Builder year(Integer year) { this.year = year; return this; }
        public Builder month(Integer month) { this.month = month; return this; }
        public Builder locked(boolean locked) { this.locked = locked; return this; }
        public Builder lockedBy(User lockedBy) { this.lockedBy = lockedBy; return this; }
        public Builder lockedAt(LocalDateTime lockedAt) { this.lockedAt = lockedAt; return this; }
        public Builder createdAt(LocalDateTime createdAt) { this.createdAt = createdAt; return this; }

        public MonthLock build() {
            return new MonthLock(id, year, month, locked, lockedBy, lockedAt, createdAt);
        }
    }
}
