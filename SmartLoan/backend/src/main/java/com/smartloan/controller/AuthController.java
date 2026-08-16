package com.smartloan.controller;

import com.smartloan.dto.*;
import com.smartloan.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest req) {
        AuthResponse res = userService.register(req);
        return ResponseEntity.ok(ApiResponse.ok("Registered successfully", res));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest req) {
        AuthResponse res = userService.login(req);
        return ResponseEntity.ok(ApiResponse.ok("Login successful", res));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(@Valid @RequestBody RefreshRequest req) {
        AuthResponse res = userService.refreshToken(req);
        return ResponseEntity.ok(ApiResponse.ok("Token refreshed", res));
    }
}
