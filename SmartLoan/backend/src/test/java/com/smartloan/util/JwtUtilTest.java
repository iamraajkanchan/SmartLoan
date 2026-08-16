package com.smartloan.util;

import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

class JwtUtilTest {

    private JwtUtil jwtUtil;

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secret", "unit-test-secret-key-min-32-characters-long");
        ReflectionTestUtils.setField(jwtUtil, "expirationMs", 1000L * 60 * 60); // 1h
        ReflectionTestUtils.setField(jwtUtil, "refreshExpirationMs", 1000L * 60 * 60 * 24 * 7); // 7d
    }

    @Test
    void generatedAccessToken_carriesEmailAndRole() {
        String token = jwtUtil.generateToken("borrower@example.com", "BORROWER");

        assertEquals("borrower@example.com", jwtUtil.extractEmail(token));
        assertEquals("BORROWER", jwtUtil.extractRole(token));
        assertFalse(jwtUtil.isTokenExpired(token));
    }

    @Test
    void isTokenValid_rejectsMismatchedEmail() {
        String token = jwtUtil.generateToken("admin@example.com", "ADMIN");

        assertTrue(jwtUtil.isTokenValid(token, "admin@example.com"));
        assertFalse(jwtUtil.isTokenValid(token, "someone-else@example.com"));
    }

    @Test
    void expiredToken_isDetectedAsExpired() {
        ReflectionTestUtils.setField(jwtUtil, "expirationMs", -1000L); // already expired
        String token = jwtUtil.generateToken("borrower@example.com", "BORROWER");

        assertTrue(jwtUtil.isTokenExpired(token));
    }

    @Test
    void garbageToken_throwsJwtException() {
        assertThrows(JwtException.class, () -> jwtUtil.extractEmail("not-a-real-token"));
    }

    @Test
    void refreshToken_hasNoRoleClaim() {
        String refresh = jwtUtil.generateRefreshToken("borrower@example.com");

        assertEquals("borrower@example.com", jwtUtil.extractEmail(refresh));
        assertNull(jwtUtil.extractRole(refresh));
    }
}
