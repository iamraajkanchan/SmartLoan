package com.smartloan.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * End-to-end check of the flow the Postman collection also exercises:
 * register -> login -> hit an admin-only endpoint as a non-admin (expect 403)
 * -> refresh the token pair. Runs against the H2 in-memory DB (dev profile),
 * with Redis mocked out so this doesn't need a live Redis instance in CI.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class AuthAndRoleGuardIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private StringRedisTemplate redisTemplate;

    @BeforeEach
    void stubRedisRateLimiter() {
        // Every request "increments" to 1 so RateLimitFilter never trips 429 in tests.
        ValueOperations<String, String> valueOps = Mockito.mock(ValueOperations.class);
        Mockito.when(redisTemplate.opsForValue()).thenReturn(valueOps);
        Mockito.when(valueOps.increment(Mockito.anyString())).thenReturn(1L);
    }

    @Test
    void borrowerCannotApproveLoans_adminCan_andRefreshTokenWorks() throws Exception {
        // 1. Register a borrower
        String registerBody = """
                {"name":"Test Borrower","email":"borrower1@test.com","password":"password123","role":"BORROWER"}
                """;
        String registerResponse = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("BORROWER"))
                .andReturn().getResponse().getContentAsString();

        JsonNode registerJson = objectMapper.readTree(registerResponse);
        String borrowerToken = registerJson.at("/data/token").asText();
        String borrowerRefreshToken = registerJson.at("/data/refreshToken").asText();

        // 2. Borrower hits an admin-only endpoint -> must be 403, proving the role guard works
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + borrowerToken))
                .andExpect(status().isForbidden());

        // 3. Register an admin and confirm they CAN reach the same endpoint
        String adminRegisterBody = """
                {"name":"Test Admin","email":"admin1@test.com","password":"password123","role":"ADMIN"}
                """;
        String adminResponse = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(adminRegisterBody))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String adminToken = objectMapper.readTree(adminResponse).at("/data/token").asText();

        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalUsers").value(2));

        // 4. Refresh token endpoint issues a fresh working access token
        String refreshBody = objectMapper.writeValueAsString(
                new java.util.HashMap<>() {{ put("refreshToken", borrowerRefreshToken); }});

        String refreshResponse = mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("borrower1@test.com"))
                .andReturn().getResponse().getContentAsString();

        String newAccessToken = objectMapper.readTree(refreshResponse).at("/data/token").asText();

        mockMvc.perform(get("/api/loans/mine")
                        .header("Authorization", "Bearer " + newAccessToken))
                .andExpect(status().isOk());
    }

    @Test
    void refreshWithGarbageToken_returns401() throws Exception {
        String body = """
                {"refreshToken":"not-a-real-token"}
                """;
        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void duplicateEmailRegistration_returns409() throws Exception {
        String body = """
                {"name":"Dup","email":"dup@test.com","password":"password123","role":"BORROWER"}
                """;
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isConflict());
    }
}
