package fit.iuh.edu.vn.QuanLyKhoHang.service;

import fit.iuh.edu.vn.QuanLyKhoHang.dto.websocket.WarehouseEventPayload;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.websocket.WarehouseWebSocketHandler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Instant;

/**
 * Dịch vụ phát sự kiện real-time sau khi transaction DB đã commit thành công,
 * đảm bảo client nhận thông báo và fetch lại dữ liệu luôn đọc được trạng thái mới nhất.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WarehouseEventPublisher {

    private final WarehouseWebSocketHandler webSocketHandler;

    public void publish(
            String eventType,
            String entityType,
            Long entityId,
            String referenceCode,
            String status,
            String message,
            Employee explicitActor) {
        Employee actor = explicitActor != null ? explicitActor : resolveCurrentActor();
        WarehouseEventPayload payload = WarehouseEventPayload.builder()
                .eventType(eventType)
                .entityType(entityType)
                .entityId(entityId)
                .referenceCode(referenceCode)
                .status(status)
                .message(message)
                .actorName(actor != null ? actor.getFullName() : "Hệ thống")
                .actorUsername(actor != null ? actor.getUsername() : null)
                .timestamp(Instant.now())
                .build();

        if (TransactionSynchronizationManager.isSynchronizationActive()
                && TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    webSocketHandler.broadcast(payload);
                }
            });
        } else {
            webSocketHandler.broadcast(payload);
        }
    }

    public void publish(String eventType, String entityType, Long entityId, String referenceCode, String status, String message) {
        publish(eventType, entityType, entityId, referenceCode, status, message, null);
    }

    private Employee resolveCurrentActor() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof Employee emp) {
                return emp;
            }
        } catch (Exception ignored) {}
        return null;
    }
}
