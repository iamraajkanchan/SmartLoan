package com.smartloan.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RepaymentRequest {

    @NotNull
    private Long emiId;

    @NotNull
    @DecimalMin(value = "0.01")
    private BigDecimal amount;
}
