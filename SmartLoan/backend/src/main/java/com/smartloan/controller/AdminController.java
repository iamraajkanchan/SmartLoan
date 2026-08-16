package com.smartloan.controller;

import com.smartloan.dto.ApiResponse;
import com.smartloan.dto.DashboardDto;
import com.smartloan.scheduler.EmiScheduler;
import com.smartloan.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AdminController {

    private final AdminService adminService;
    private final EmiScheduler emiScheduler;

    public AdminController(AdminService adminService, EmiScheduler emiScheduler) {
        this.adminService = adminService;
        this.emiScheduler = emiScheduler;
    }

    @GetMapping("/admin/dashboard")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<DashboardDto>> dashboard() {
        return ResponseEntity.ok(ApiResponse.ok("Dashboard stats", adminService.getDashboard()));
    }

    /**
     * Manually trigger the EMI reminder/overdue job — handy for testing
     * without waiting for the 8 AM cron to fire.
     */
    @PostMapping("/scheduler/run-emi")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> runEmiJob() {
        emiScheduler.runDailyEmiCheck();
        return ResponseEntity.ok(ApiResponse.ok("EMI scheduler job triggered", null));
    }
}
