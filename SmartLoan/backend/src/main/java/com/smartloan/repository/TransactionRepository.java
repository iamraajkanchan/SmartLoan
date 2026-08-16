package com.smartloan.repository;

import com.smartloan.entity.Transaction;
import com.smartloan.entity.enums.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findByLoanId(Long loanId);

    // Aggregated in the DB instead of pulling every row into memory (see
    // AdminService.getDashboard) — this is the query the README's "known
    // simplifications" section suggested swapping in once you're past demo scale.
    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.type = :type")
    BigDecimal sumAmountByType(@Param("type") TransactionType type);
}
