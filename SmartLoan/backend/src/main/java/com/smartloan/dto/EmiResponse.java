package com.smartloan.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmiResponse {
    private Long id;
    private LocalDate dueDate;
    private BigDecimal amount;
    private String status;
    private LocalDateTime paidAt;
    private Integer emiNumber;  // 1-based index for easy display
}
