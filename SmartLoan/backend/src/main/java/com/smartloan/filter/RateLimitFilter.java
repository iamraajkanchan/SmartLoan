package com.smartloan.filter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;

/**
 * Fixed-window rate limiter backed by Redis so the counter is shared
 * across every instance of the app (unlike an in-memory HashMap, which
 * would only limit requests hitting that one instance).
 *
 * Key = "rl:{clientIp}"  ->  INCR, first hit sets an EXPIRE of windowSeconds.
 */
@Component
@Order(3)
public class RateLimitFilter extends OncePerRequestFilter {

    private final StringRedisTemplate redisTemplate;

    @Value("${rate-limit.capacity}")
    private int capacity;

    @Value("${rate-limit.window-seconds}")
    private int windowSeconds;

    public RateLimitFilter(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String clientKey = "rl:" + resolveClientId(request);

        Long count = redisTemplate.opsForValue().increment(clientKey);
        if (count != null && count == 1L) {
            redisTemplate.expire(clientKey, Duration.ofSeconds(windowSeconds));
        }

        if (count != null && count > capacity) {
            response.setStatus(429); // 429 Too Many Requests
            response.setContentType("application/json");
            response.getWriter().write(
                    "{\"success\":false,\"message\":\"Rate limit exceeded. Try again later.\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String resolveClientId(HttpServletRequest request) {
        // Prefer authenticated user email if the JwtFilter already ran and set it;
        // otherwise fall back to IP so anonymous endpoints are still protected.
        Object auth = request.getAttribute("authenticatedEmail");
        if (auth != null) {
            return auth.toString();
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        return forwarded != null ? forwarded.split(",")[0].trim() : request.getRemoteAddr();
    }
}
