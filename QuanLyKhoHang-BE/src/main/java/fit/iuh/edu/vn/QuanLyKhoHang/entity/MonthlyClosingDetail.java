package fit.iuh.edu.vn.QuanLyKhoHang.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "monthly_closing_details")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class MonthlyClosingDetail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "closing_detail_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "closing_id", nullable = false)
    @JsonIgnore
    private MonthlyClosing monthlyClosing;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "category"})
    private Product product;

    @Column(name = "opening_quantity", nullable = false)
    @Builder.Default
    private Integer openingQuantity = 0;

    @Column(name = "opening_value", precision = 15, scale = 2)
    private BigDecimal openingValue;

    @Column(name = "total_received", nullable = false)
    @Builder.Default
    private Integer totalReceived = 0;

    @Column(name = "received_value", precision = 15, scale = 2)
    private BigDecimal receivedValue;

    @Column(name = "total_issued", nullable = false)
    @Builder.Default
    private Integer totalIssued = 0;

    @Column(name = "issued_unit_cost", precision = 15, scale = 2)
    private BigDecimal issuedUnitCost;

    @Column(name = "issued_value", precision = 15, scale = 2)
    private BigDecimal issuedValue;

    @Column(name = "closing_quantity", nullable = false)
    @Builder.Default
    private Integer closingQuantity = 0;

    @Column(name = "closing_value", precision = 15, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal closingValue = BigDecimal.ZERO;
}
