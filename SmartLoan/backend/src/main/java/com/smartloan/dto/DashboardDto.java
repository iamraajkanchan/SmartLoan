package com.smartloan.dto;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardDto {
    private long totalUsers;
    private long totalLoans;
    private long pendingLoans;
    private long activeLoans;
    private long overdueEmis;
    private BigDecimal totalDisbursed;
    private BigDecimal totalRepaid;
}
