package com.smartloan.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LoanApplyRequest {

    @NotNull(message = "Amount is required")
    @DecimalMin(value = "1000.0", message = "Minimum loan amount is ₹1,000")
    @DecimalMax(value = "10000000.0", message = "Maximum loan amount is ₹1,00,00,000")
    private BigDecimal amount;

    @NotNull(message = "Interest rate is required")
    @DecimalMin(value = "1.0", message = "Minimum interest rate is 1%")
    @DecimalMax(value = "36.0", message = "Maximum interest rate is 36%")
    private BigDecimal interestRate;

    @NotNull(message = "Tenure is required")
    @Min(value = 1, message = "Minimum tenure is 1 month")
    @Max(value = 360, message = "Maximum tenure is 360 months")
    private Integer tenureMonths;

    @Size(max = 500, message = "Purpose cannot exceed 500 characters")
    private String purpose;  // IMPROVEMENT: added loan purpose field
}
