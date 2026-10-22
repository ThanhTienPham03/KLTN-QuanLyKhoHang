package fit.iuh.edu.vn.QuanLyKhoHang.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "receipt_details")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@com.fasterxml.jackson.annotation.JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class ReceiptDetail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receipt_id", nullable = false)
    private Receipt receipt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    private Integer quantity;

    private BigDecimal unitPrice;

    @OneToMany(mappedBy = "importDetail", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<ImeiSerial> importedImeis = new ArrayList<>();

    @OneToMany(mappedBy = "exportDetail")
    @Builder.Default
    private List<ImeiSerial> exportedImeis = new ArrayList<>();
}
