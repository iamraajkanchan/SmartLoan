package com.smartloan.repository;

import com.smartloan.entity.LoanEmi;
import com.smartloan.entity.enums.EmiStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface EmiRepository extends JpaRepository<LoanEmi, Long> {
    List<LoanEmi> findByLoanId(Long loanId);
    List<LoanEmi> findByStatusAndDueDateLessThanEqual(EmiStatus status, LocalDate date);
    List<LoanEmi> findByStatusAndDueDate(EmiStatus status, LocalDate date);
}
