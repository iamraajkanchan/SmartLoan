package com.smartloan.service;

import com.smartloan.dto.EmiResponse;
import com.smartloan.dto.LoanApplyRequest;
import com.smartloan.dto.LoanResponse;
import com.smartloan.entity.*;
import com.smartloan.entity.enums.*;
import com.smartloan.exception.CustomExceptions.*;
import com.smartloan.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class LoanService {

    private final LoanRepository loanRepository;
    private final EmiRepository emiRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;

    public LoanService(LoanRepository loanRepository, EmiRepository emiRepository,
                       TransactionRepository transactionRepository, UserRepository userRepository,
                       AuditLogRepository auditLogRepository) {
        this.loanRepository = loanRepository;
        this.emiRepository = emiRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public LoanResponse applyForLoan(String borrowerEmail, LoanApplyRequest req) {
        User borrower = userRepository.findByEmail(borrowerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Borrower not found"));

        if (borrower.getRole() != Role.BORROWER) {
            throw new BadRequestException("Only BORROWER accounts can apply for loans");
        }

        // IMPROVEMENT: Prevent multiple PENDING loans for the same borrower
        long pendingCount = loanRepository.countByBorrowerIdAndStatus(borrower.getId(), LoanStatus.PENDING);
        if (pendingCount >= 3) {
            throw new BadRequestException("You already have 3 pending loan applications. Please wait for them to be reviewed.");
        }

        Loan loan = Loan.builder()
                .borrower(borrower)
                .amount(req.getAmount())
                .interestRate(req.getInterestRate())
                .tenureMonths(req.getTenureMonths())
                .purpose(req.getPurpose())
                .status(LoanStatus.PENDING)
                .build();

        loanRepository.save(loan);
        audit("Loan", loan.getId(), "APPLIED", borrowerEmail);

        return toResponse(loan, false);
    }

    @Transactional
    public LoanResponse approveLoan(Long loanId, String adminEmail) {
        Loan loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found: " + loanId));

        if (loan.getStatus() != LoanStatus.PENDING) {
            throw new BadRequestException("Only PENDING loans can be approved");
        }

        loan.setStatus(LoanStatus.ACTIVE);
        loan.setApprovedAt(LocalDateTime.now()); // IMPROVEMENT: record approval timestamp
        generateEmiSchedule(loan);
        loanRepository.save(loan);

        transactionRepository.save(Transaction.builder()
                .loan(loan)
                .type(TransactionType.DISBURSEMENT)
                .amount(loan.getAmount())
                .build());

        audit("Loan", loan.getId(), "APPROVED", adminEmail);
        return toResponse(loan, true);
    }

    // IMPROVEMENT: Added reject loan functionality
    @Transactional
    public LoanResponse rejectLoan(Long loanId, String adminEmail) {
        Loan loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found: " + loanId));

        if (loan.getStatus() != LoanStatus.PENDING) {
            throw new BadRequestException("Only PENDING loans can be rejected");
        }

        loan.setStatus(LoanStatus.REJECTED);
        loanRepository.save(loan);
        audit("Loan", loan.getId(), "REJECTED", adminEmail);
        return toResponse(loan, false);
    }

    @Transactional
    public void repay(Long loanId, Long emiId, BigDecimal amount, String payerEmail) {
        Loan loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found: " + loanId));

        if (loan.getStatus() != LoanStatus.ACTIVE) {
            throw new BadRequestException("Loan is not active");
        }

        LoanEmi emi = emiRepository.findById(emiId)
                .orElseThrow(() -> new ResourceNotFoundException("EMI not found: " + emiId));

        if (!emi.getLoan().getId().equals(loan.getId())) {
            throw new BadRequestException("EMI does not belong to this loan");
        }
        if (emi.getStatus() == EmiStatus.PAID) {
            throw new BadRequestException("EMI already paid");
        }
        if (amount.compareTo(emi.getAmount()) < 0) {
            throw new BadRequestException("Repayment amount (" + amount + ") is less than EMI due (" + emi.getAmount() + ")");
        }

        emi.setStatus(EmiStatus.PAID);
        emi.setPaidAt(LocalDateTime.now());
        emiRepository.save(emi);

        transactionRepository.save(Transaction.builder()
                .loan(loan)
                .type(TransactionType.REPAYMENT)
                .amount(amount)
                .build());

        boolean allPaid = emiRepository.findByLoanId(loan.getId()).stream()
                .allMatch(e -> e.getStatus() == EmiStatus.PAID);
        if (allPaid) {
            loan.setStatus(LoanStatus.CLOSED);
            loan.setClosedAt(LocalDateTime.now()); // IMPROVEMENT: track closure timestamp
            loanRepository.save(loan);
        }

        audit("LoanEmi", emi.getId(), "REPAID", payerEmail);
    }

    public List<LoanResponse> getLoansForUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return loanRepository.findByBorrowerId(user.getId()).stream()
                .map(loan -> toResponse(loan, true))
                .toList();
    }

    // IMPROVEMENT: Admin can fetch all loans with optional status filter
    public List<LoanResponse> getAllLoans(String status) {
        if (status != null && !status.isBlank()) {
            LoanStatus loanStatus;
            try {
                loanStatus = LoanStatus.valueOf(status.toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new BadRequestException("Invalid status: " + status);
            }
            return loanRepository.findByStatus(loanStatus).stream()
                    .map(loan -> toResponse(loan, false))
                    .toList();
        }
        return loanRepository.findAll().stream()
                .map(loan -> toResponse(loan, false))
                .toList();
    }

    /**
     * EMI schedule uses reducing-balance formula:
     * EMI = P * r * (1+r)^n / ((1+r)^n - 1)
     * where r = monthly rate, n = tenure months
     * This is the standard bank EMI formula (more accurate than flat rate).
     */
    private void generateEmiSchedule(Loan loan) {
        BigDecimal principal = loan.getAmount();
        BigDecimal annualRate = loan.getInterestRate();
        int n = loan.getTenureMonths();

        // Monthly interest rate
        BigDecimal monthlyRate = annualRate.divide(BigDecimal.valueOf(1200), 10, RoundingMode.HALF_UP);

        BigDecimal emiAmount;
        if (monthlyRate.compareTo(BigDecimal.ZERO) == 0) {
            // Zero interest edge case
            emiAmount = principal.divide(BigDecimal.valueOf(n), 2, RoundingMode.HALF_UP);
        } else {
            // Reducing balance EMI formula
            BigDecimal onePlusR = BigDecimal.ONE.add(monthlyRate);
            BigDecimal pow = onePlusR.pow(n);
            emiAmount = principal.multiply(monthlyRate).multiply(pow)
                    .divide(pow.subtract(BigDecimal.ONE), 2, RoundingMode.HALF_UP);
        }

        LocalDate firstDueDate = LocalDate.now().plusMonths(1);
        for (int i = 0; i < n; i++) {
            LoanEmi emi = LoanEmi.builder()
                    .loan(loan)
                    .dueDate(firstDueDate.plusMonths(i))
                    .amount(emiAmount)
                    .status(EmiStatus.PENDING)
                    .build();
            loan.getEmis().add(emi);
        }
    }

    private void audit(String entity, Long entityId, String action, String changedBy) {
        auditLogRepository.save(AuditLog.builder()
                .entity(entity)
                .entityId(entityId)
                .action(action)
                .changedBy(changedBy)
                .build());
    }

    private LoanResponse toResponse(Loan loan, boolean includeEmis) {
        // Calculate EMI amount for display even without generating schedule
        BigDecimal emiAmount = null;
        BigDecimal totalPayable = null;

        if (!loan.getEmis().isEmpty()) {
            emiAmount = loan.getEmis().get(0).getAmount();
            totalPayable = emiAmount.multiply(BigDecimal.valueOf(loan.getTenureMonths()));
        }

        List<EmiResponse> emiResponses = null;
        if (includeEmis && !loan.getEmis().isEmpty()) {
            AtomicInteger counter = new AtomicInteger(1);
            emiResponses = loan.getEmis().stream()
                    .sorted((a, b) -> a.getDueDate().compareTo(b.getDueDate()))
                    .map(emi -> EmiResponse.builder()
                            .id(emi.getId())
                            .dueDate(emi.getDueDate())
                            .amount(emi.getAmount())
                            .status(emi.getStatus().name())
                            .paidAt(emi.getPaidAt())
                            .emiNumber(counter.getAndIncrement())
                            .build())
                    .toList();
        }

        return LoanResponse.builder()
                .id(loan.getId())
                .borrowerEmail(loan.getBorrower().getEmail())
                .borrowerName(loan.getBorrower().getName())
                .lenderEmail(loan.getLender() != null ? loan.getLender().getEmail() : null)
                .amount(loan.getAmount())
                .interestRate(loan.getInterestRate())
                .tenureMonths(loan.getTenureMonths())
                .purpose(loan.getPurpose())
                .status(loan.getStatus().name())
                .totalPayable(totalPayable)
                .emiAmount(emiAmount)
                .createdAt(loan.getCreatedAt())
                .approvedAt(loan.getApprovedAt())
                .emis(emiResponses)
                .build();
    }
}
