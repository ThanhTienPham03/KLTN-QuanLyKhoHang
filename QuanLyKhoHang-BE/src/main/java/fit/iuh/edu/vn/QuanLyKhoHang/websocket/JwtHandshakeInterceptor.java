package fit.iuh.edu.vn.QuanLyKhoHang.websocket;

import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.security.JwtCookieHelper;
import fit.iuh.edu.vn.QuanLyKhoHang.security.JwtUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.lang.NonNull;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.util.List;
import java.util.Map;

/**
 * Xác thực JWT từ query param (?token=...), header Authorization hoặc HttpOnly Cookie khi client nâng cấp kết nối WebSocket.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtHandshakeInterceptor implements HandshakeInterceptor {

    public static final String ATTR_USERNAME = "username";
    public static final String ATTR_ROLE = "role";

    private final JwtUtils jwtUtils;
    private final UserDetailsService userDetailsService;

    @Value("${app.jwt.cookie-name:" + JwtCookieHelper.DEFAULT_COOKIE_NAME + "}")
    private String jwtCookieName = JwtCookieHelper.DEFAULT_COOKIE_NAME;

    @Override
    public boolean beforeHandshake(
            @NonNull ServerHttpRequest request,
            @NonNull ServerHttpResponse response,
            @NonNull WebSocketHandler wsHandler,
            @NonNull Map<String, Object> attributes) {
        String token = extractToken(request);
        if (!StringUtils.hasText(token)) {
            log.warn("WebSocket handshake rejected: missing JWT token");
            response.setStatusCode(HttpStatus.UNAUTHORIZED);
            return false;
        }

        try {
            String username = jwtUtils.extractUsername(token);
            if (!StringUtils.hasText(username)) {
                response.setStatusCode(HttpStatus.UNAUTHORIZED);
                return false;
            }
            UserDetails userDetails = userDetailsService.loadUserByUsername(username);
            if (!jwtUtils.isTokenValid(token, userDetails) || !userDetails.isEnabled()) {
                log.warn("WebSocket handshake rejected: invalid or disabled token for {}", username);
                response.setStatusCode(HttpStatus.UNAUTHORIZED);
                return false;
            }

            attributes.put(ATTR_USERNAME, userDetails.getUsername());
            if (userDetails instanceof Employee emp && emp.getRole() != null) {
                attributes.put(ATTR_ROLE, emp.getRole().name());
            }
            return true;
        } catch (Exception ex) {
            log.warn("WebSocket handshake error: {}", ex.getMessage());
            response.setStatusCode(HttpStatus.UNAUTHORIZED);
            return false;
        }
    }

    @Override
    public void afterHandshake(
            @NonNull ServerHttpRequest request,
            @NonNull ServerHttpResponse response,
            @NonNull WebSocketHandler wsHandler,
            Exception exception) {
        // No-op
    }

    private String extractToken(ServerHttpRequest request) {
        if (request instanceof ServletServerHttpRequest servletRequest) {
            String paramToken = servletRequest.getServletRequest().getParameter("token");
            if (StringUtils.hasText(paramToken)) {
                return paramToken.trim();
            }
        }
        String bearerToken = JwtCookieHelper.extractBearerToken(request.getHeaders().getFirst("Authorization"));
        if (bearerToken != null) {
            return bearerToken;
        }
        if (request instanceof ServletServerHttpRequest servletRequest) {
            String cookieToken = JwtCookieHelper.extractTokenFromCookies(servletRequest.getServletRequest(), jwtCookieName);
            if (cookieToken != null) {
                return cookieToken;
            }
        }
        List<String> cookieHeaders = request.getHeaders().get("Cookie");
        if (cookieHeaders != null) {
            for (String header : cookieHeaders) {
                String cookieToken = JwtCookieHelper.extractTokenFromCookieHeader(header, jwtCookieName);
                if (cookieToken != null) {
                    return cookieToken;
                }
            }
        }
        return null;
    }
}
