package com.smartloan.scheduler;

import com.smartloan.entity.LoanEmi;
import com.smartloan.entity.enums.EmiStatus;
import com.smartloan.repository.EmiRepository;
import com.smartloan.service.NotificationService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
public class EmiScheduler {

    private final EmiRepository emiRepository;
    private final NotificationService notificationService;

    public EmiScheduler(EmiRepository emiRepository, NotificationService notificationService) {
        this.emiRepository = emiRepository;
        this.notificationService = notificationService;
    }

    /**
     * Runs daily at 8 AM server time. Sends a reminder for EMIs due in exactly
     * 3 days, and flags anything past its due date as OVERDUE + sends an alert.
     * cron: sec min hour day month weekday
     */
    @Scheduled(cron = "0 0 8 * * *")
    public void runDailyEmiCheck() {
        sendUpcomingReminders();
        flagOverdueEmis();
    }

    public void sendUpcomingReminders() {
        LocalDate reminderDate = LocalDate.now().plusDays(3);
        List<LoanEmi> dueSoon = emiRepository.findByStatusAndDueDate(EmiStatus.PENDING, reminderDate);

        for (LoanEmi emi : dueSoon) {
            var borrower = emi.getLoan().getBorrower();
            notificationService.sendEmiReminder(
                    borrower.getEmail(), borrower.getName(),
                    emi.getAmount().toString(), emi.getDueDate().toString());
        }
    }

    public void flagOverdueEmis() {
        List<LoanEmi> overdue = emiRepository.findByStatusAndDueDateLessThanEqual(
                EmiStatus.PENDING, LocalDate.now().minusDays(1));

        for (LoanEmi emi : overdue) {
            emi.setStatus(EmiStatus.OVERDUE);
            emiRepository.save(emi);

            var borrower = emi.getLoan().getBorrower();
            notificationService.sendOverdueAlert(
                    borrower.getEmail(), borrower.getName(),
                    emi.getAmount().toString(), emi.getDueDate().toString());
        }
    }
}
