package fit.iuh.edu.vn.QuanLyKhoHang.security;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseCookie;
import org.springframework.util.StringUtils;

import java.time.Duration;

/**
 * Tiện ích tạo và đọc JWT Cookie (HttpOnly) dùng chung cho HTTP Filter, AuthController và WebSocket Handshake.
 */
public final class JwtCookieHelper {

    public static final String DEFAULT_COOKIE_NAME = "techwms_token";

    private JwtCookieHelper() {
    }

    public static String extractBearerToken(String authHeader) {
        if (StringUtils.hasText(authHeader) && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            return StringUtils.hasText(token) ? token : null;
        }
        return null;
    }

    public static String extractTokenFromCookies(HttpServletRequest request, String cookieName) {
        if (request == null || request.getCookies() == null || !StringUtils.hasText(cookieName)) {
            return null;
        }
        for (Cookie cookie : request.getCookies()) {
            if (cookieName.equals(cookie.getName()) && StringUtils.hasText(cookie.getValue())) {
                return cookie.getValue().trim();
            }
        }
        return null;
    }

    public static String extractTokenFromCookieHeader(String cookieHeader, String cookieName) {
        if (!StringUtils.hasText(cookieHeader) || !StringUtils.hasText(cookieName)) {
            return null;
        }
        String[] pairs = cookieHeader.split(";");
        for (String pair : pairs) {
            String[] parts = pair.trim().split("=", 2);
            if (parts.length == 2 && cookieName.equals(parts[0].trim()) && StringUtils.hasText(parts[1])) {
                return parts[1].trim();
            }
        }
        return null;
    }

    public static boolean resolveSecureFlag(HttpServletRequest request, String cookieSecureMode) {
        if ("true".equalsIgnoreCase(cookieSecureMode)) {
            return true;
        }
        if ("false".equalsIgnoreCase(cookieSecureMode)) {
            return false;
        }
        if (request == null) {
            return false;
        }
        if (request.isSecure()) {
            return true;
        }
        String forwardedProto = request.getHeader("X-Forwarded-Proto");
        return StringUtils.hasText(forwardedProto) && forwardedProto.split(",")[0].trim().equalsIgnoreCase("https");
    }

    public static ResponseCookie buildJwtCookie(
            String cookieName,
            String token,
            long maxAgeSeconds,
            String sameSite,
            boolean secure) {
        ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(
                        StringUtils.hasText(cookieName) ? cookieName : DEFAULT_COOKIE_NAME,
                        token != null ? token : "")
                .httpOnly(true)
                .secure(secure)
                .path("/")
                .sameSite(StringUtils.hasText(sameSite) ? sameSite : "Lax");

        if (maxAgeSeconds >= 0) {
            builder.maxAge(Duration.ofSeconds(maxAgeSeconds));
        }

        return builder.build();
    }
}
