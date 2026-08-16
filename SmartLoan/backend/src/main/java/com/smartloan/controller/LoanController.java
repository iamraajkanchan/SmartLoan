package com.smartloan.controller;

import com.smartloan.dto.*;
import com.smartloan.service.LoanService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/loans")
public class LoanController {

    private final LoanService loanService;

    public LoanController(LoanService loanService) {
        this.loanService = loanService;
    }

    @PostMapping("/apply")
    @PreAuthorize("hasRole('BORROWER')")
    public ResponseEntity<ApiResponse<LoanResponse>> apply(@Valid @RequestBody LoanApplyRequest req,
                                                           Authentication auth) {
        LoanResponse res = loanService.applyForLoan(auth.getName(), req);
        return ResponseEntity.ok(ApiResponse.ok("Loan application submitted", res));
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<LoanResponse>> approve(@PathVariable Long id, Authentication auth) {
        LoanResponse res = loanService.approveLoan(id, auth.getName());
        return ResponseEntity.ok(ApiResponse.ok("Loan approved and EMI schedule generated", res));
    }

    // IMPROVEMENT: Reject endpoint
    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<LoanResponse>> reject(@PathVariable Long id, Authentication auth) {
        LoanResponse res = loanService.rejectLoan(id, auth.getName());
        return ResponseEntity.ok(ApiResponse.ok("Loan application rejected", res));
    }

    @PostMapping("/{id}/repay")
    @PreAuthorize("hasAnyRole('BORROWER','ADMIN')")
    public ResponseEntity<ApiResponse<Void>> repay(@PathVariable Long id,
                                                   @Valid @RequestBody RepaymentRequest req,
                                                   Authentication auth) {
        loanService.repay(id, req.getEmiId(), req.getAmount(), auth.getName());
        return ResponseEntity.ok(ApiResponse.ok("EMI repayment recorded", null));
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('BORROWER')")
    public ResponseEntity<ApiResponse<List<LoanResponse>>> myLoans(Authentication auth) {
        List<LoanResponse> res = loanService.getLoansForUser(auth.getName());
        return ResponseEntity.ok(ApiResponse.ok("Loans fetched", res));
    }

    // IMPROVEMENT: Admin can view all loans with optional status filter
    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<LoanResponse>>> allLoans(
            @RequestParam(required = false) String status) {
        List<LoanResponse> res = loanService.getAllLoans(status);
        return ResponseEntity.ok(ApiResponse.ok("All loans fetched", res));
    }
}
