package com.smartloan.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoanResponse {

    private Long id;
    private String borrowerEmail;
    private String borrowerName;        // IMPROVEMENT: include borrower name
    private String lenderEmail;
    private BigDecimal amount;
    private BigDecimal interestRate;
    private Integer tenureMonths;
    private String purpose;             // IMPROVEMENT: return purpose
    private String status;
    private BigDecimal totalPayable;    // IMPROVEMENT: pre-calculated total
    private BigDecimal emiAmount;       // IMPROVEMENT: show EMI amount upfront
    private LocalDateTime createdAt;
    private LocalDateTime approvedAt;   // IMPROVEMENT: when it was approved
    private List<EmiResponse> emis;     // IMPROVEMENT: include EMI list
}
