package com.smartloan.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/**
 * Wraps outbound email so callers never block on the SMTP round trip.
 * @Async (enabled via @EnableAsync on the main class) runs this on a
 * separate thread pool, which matters most when EmiScheduler fires
 * dozens/hundreds of reminders in one run.
 */
@Service
public class NotificationService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:noreply@smartloan.local}")
    private String fromAddress;

    public NotificationService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Async
    public void sendEmiReminder(String toEmail, String borrowerName, String amount, String dueDate) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(toEmail);
        message.setSubject("SmartLoan: EMI Payment Reminder");
        message.setText(String.format(
                "Hi %s,%n%nThis is a reminder that your EMI of %s is due on %s.%n" +
                "Please make the payment to avoid late fees.%n%nSmartLoan",
                borrowerName, amount, dueDate));
        try {
            mailSender.send(message);
        } catch (Exception e) {
            // In production: log + push to a retry queue instead of swallowing silently.
            System.err.println("Failed to send EMI reminder to " + toEmail + ": " + e.getMessage());
        }
    }

    @Async
    public void sendOverdueAlert(String toEmail, String borrowerName, String amount, String dueDate) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(toEmail);
        message.setSubject("SmartLoan: OVERDUE EMI Payment");
        message.setText(String.format(
                "Hi %s,%n%nYour EMI of %s due on %s is now OVERDUE.%n" +
                "Please pay immediately to avoid penalties and credit score impact.%n%nSmartLoan",
                borrowerName, amount, dueDate));
        try {
            mailSender.send(message);
        } catch (Exception e) {
            System.err.println("Failed to send overdue alert to " + toEmail + ": " + e.getMessage());
        }
    }
}
