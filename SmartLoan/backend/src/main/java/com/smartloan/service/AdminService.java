package com.smartloan.service;

import com.smartloan.dto.DashboardDto;
import com.smartloan.entity.enums.EmiStatus;
import com.smartloan.entity.enums.LoanStatus;
import com.smartloan.entity.enums.TransactionType;
import com.smartloan.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final LoanRepository loanRepository;
    private final EmiRepository emiRepository;
    private final TransactionRepository transactionRepository;

    public AdminService(UserRepository userRepository, LoanRepository loanRepository,
                         EmiRepository emiRepository, TransactionRepository transactionRepository) {
        this.userRepository = userRepository;
        this.loanRepository = loanRepository;
        this.emiRepository = emiRepository;
        this.transactionRepository = transactionRepository;
    }

    public DashboardDto getDashboard() {
        long totalUsers = userRepository.count();
        long totalLoans = loanRepository.count();
        long pendingLoans = loanRepository.countByStatus(LoanStatus.PENDING);
        long activeLoans = loanRepository.countByStatus(LoanStatus.ACTIVE);
        long overdueEmis = emiRepository.findByStatusAndDueDateLessThanEqual(
                EmiStatus.OVERDUE, LocalDate.now()).size();

        BigDecimal totalDisbursed = transactionRepository.sumAmountByType(TransactionType.DISBURSEMENT);
        BigDecimal totalRepaid = transactionRepository.sumAmountByType(TransactionType.REPAYMENT);

        return DashboardDto.builder()
                .totalUsers(totalUsers)
                .totalLoans(totalLoans)
                .pendingLoans(pendingLoans)
                .activeLoans(activeLoans)
                .overdueEmis(overdueEmis)
                .totalDisbursed(totalDisbursed)
                .totalRepaid(totalRepaid)
                .build();
    }
}
