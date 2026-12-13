package fit.iuh.edu.vn.QuanLyKhoHang.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import fit.iuh.edu.vn.QuanLyKhoHang.dto.websocket.WarehouseEventPayload;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * Quản lý kết nối WebSocket real-time và broadcast sự kiện nghiệp vụ tới các client Web/Mobile đang mở.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class WarehouseWebSocketHandler extends TextWebSocketHandler {

    private final ObjectMapper objectMapper;
    private final Set<WebSocketSession> sessions = new CopyOnWriteArraySet<>();

    @Override
    public void afterConnectionEstablished(@NonNull WebSocketSession session) {
        sessions.add(session);
        Object username = session.getAttributes().get(JwtHandshakeInterceptor.ATTR_USERNAME);
        log.info("WebSocket connected: sessionId={}, user={}, activeSessions={}", session.getId(), username, sessions.size());
    }

    @Override
    protected void handleTextMessage(@NonNull WebSocketSession session, @NonNull TextMessage message) {
        String payload = message.getPayload();
        if ("PING".equalsIgnoreCase(payload) || "{\"type\":\"PING\"}".equalsIgnoreCase(payload)) {
            sendSafe(session, "{\"type\":\"PONG\"}");
        }
    }

    @Override
    public void afterConnectionClosed(@NonNull WebSocketSession session, @NonNull CloseStatus status) {
        sessions.remove(session);
        log.debug("WebSocket closed: sessionId={}, status={}, activeSessions={}", session.getId(), status, sessions.size());
    }

    @Override
    public void handleTransportError(@NonNull WebSocketSession session, @NonNull Throwable exception) {
        sessions.remove(session);
        log.debug("WebSocket transport error: sessionId={}, msg={}", session.getId(), exception.getMessage());
    }

    /**
     * Broadcast một sự kiện kho tới toàn bộ client đang kết nối.
     */
    public void broadcast(WarehouseEventPayload event) {
        if (sessions.isEmpty()) {
            return;
        }
        try {
            String json = objectMapper.writeValueAsString(event);
            boolean managerOnly = event != null && ("STAFF_CHANGED".equals(event.getEventType())
                    || "AUDIT_LOG_UPDATED".equals(event.getEventType()));
            for (WebSocketSession session : sessions) {
                if (!session.isOpen()) {
                    sessions.remove(session);
                    continue;
                }
                if (managerOnly && !"QUAN_LY_KHO".equals(session.getAttributes().get(JwtHandshakeInterceptor.ATTR_ROLE))) {
                    continue;
                }
                sendSafe(session, json);
            }
        } catch (Exception ex) {
            log.warn("Failed to serialize/broadcast WebSocket event: {}", ex.getMessage());
        }
    }

    private void sendSafe(WebSocketSession session, String text) {
        synchronized (session) {
            if (!session.isOpen()) {
                return;
            }
            try {
                session.sendMessage(new TextMessage(text));
            } catch (IOException | IllegalStateException ex) {
                log.debug("Removing dead WebSocket session {}: {}", session.getId(), ex.getMessage());
                sessions.remove(session);
            }
        }
    }
}
