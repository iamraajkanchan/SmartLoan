package com.smartloan.repository;

import com.smartloan.entity.Loan;
import com.smartloan.entity.enums.LoanStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LoanRepository extends JpaRepository<Loan, Long> {
    List<Loan> findByBorrowerId(Long borrowerId);
    List<Loan> findByStatus(LoanStatus status);
    long countByStatus(LoanStatus status);
    // IMPROVEMENT: count pending loans per borrower to enforce limit
    long countByBorrowerIdAndStatus(Long borrowerId, LoanStatus status);
}
