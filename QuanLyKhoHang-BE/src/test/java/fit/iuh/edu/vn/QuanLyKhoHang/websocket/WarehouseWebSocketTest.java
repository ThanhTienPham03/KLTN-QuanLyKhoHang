package fit.iuh.edu.vn.QuanLyKhoHang.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import fit.iuh.edu.vn.QuanLyKhoHang.entity.Employee;
import fit.iuh.edu.vn.QuanLyKhoHang.enums.Role;
import fit.iuh.edu.vn.QuanLyKhoHang.security.JwtUtils;
import fit.iuh.edu.vn.QuanLyKhoHang.service.WarehouseEventPublisher;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.http.server.ServletServerHttpResponse;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.WebSocketSession;

import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WarehouseWebSocketTest {

    @Mock
    private WebSocketSession session;
    @Mock
    private JwtUtils jwtUtils;
    @Mock
    private UserDetailsService userDetailsService;
    @Mock
    private WebSocketHandler wsHandler;

    @Test
    @DisplayName("WarehouseWebSocketHandler broadcast gửi JSON event cho session đang mở và phản hồi PONG khi nhận PING")
    void handlerBroadcastsAndRespondsToPing() throws Exception {
        ObjectMapper mapper = new ObjectMapper().registerModule(new JavaTimeModule());
        WarehouseWebSocketHandler handler = new WarehouseWebSocketHandler(mapper);

        when(session.getId()).thenReturn("sess-1");
        when(session.isOpen()).thenReturn(true);
        when(session.getAttributes()).thenReturn(Map.of(JwtHandshakeInterceptor.ATTR_USERNAME, "EMP001"));

        handler.afterConnectionEstablished(session);
        handler.handleTextMessage(session, new TextMessage("PING"));

        WarehouseEventPublisher publisher = new WarehouseEventPublisher(handler);
        Employee actor = Employee.builder().employeeCode("EMP001").fullName("Quản Trị Viên").role(Role.QUAN_LY_KHO)
                .build();
        publisher.publish("RECEIPT_CREATED", "RECEIPT", 10L, "PN-261206-0001", "CHO_DUYET", "Tạo phiếu mới", actor);

        ArgumentCaptor<TextMessage> msgCaptor = ArgumentCaptor.forClass(TextMessage.class);
        verify(session, times(2)).sendMessage(msgCaptor.capture());

        assertEquals("{\"type\":\"PONG\"}", msgCaptor.getAllValues().get(0).getPayload());
        String eventJson = msgCaptor.getAllValues().get(1).getPayload();
        assertTrue(eventJson.contains("RECEIPT_CREATED"));
        assertTrue(eventJson.contains("PN-261206-0001"));
    }

    @Test
    @DisplayName("JwtHandshakeInterceptor từ chối khi thiếu token và chấp nhận khi token hợp lệ")
    void handshakeValidatesJwtToken() {
        JwtHandshakeInterceptor interceptor = new JwtHandshakeInterceptor(jwtUtils, userDetailsService);

        MockHttpServletRequest noTokenReq = new MockHttpServletRequest("GET", "/ws/events");
        MockHttpServletResponse noTokenRes = new MockHttpServletResponse();
        boolean rejected = interceptor.beforeHandshake(
                new ServletServerHttpRequest(noTokenReq),
                new ServletServerHttpResponse(noTokenRes),
                wsHandler,
                new HashMap<>());
        assertFalse(rejected);
        assertEquals(HttpStatus.UNAUTHORIZED.value(), noTokenRes.getStatus());

        Employee emp = Employee.builder()
                .employeeCode("EMP002")
                .fullName("Nguyễn Văn Kho")
                .role(Role.NHAN_VIEN_KHO)
                .active(true)
                .build();
        when(jwtUtils.extractUsername("valid-jwt")).thenReturn("EMP002");
        when(userDetailsService.loadUserByUsername("EMP002")).thenReturn(emp);
        when(jwtUtils.isTokenValid("valid-jwt", emp)).thenReturn(true);

        MockHttpServletRequest validReq = new MockHttpServletRequest("GET", "/ws/events");
        validReq.setParameter("token", "valid-jwt");
        MockHttpServletResponse validRes = new MockHttpServletResponse();
        Map<String, Object> attrs = new HashMap<>();
        boolean accepted = interceptor.beforeHandshake(
                new ServletServerHttpRequest(validReq),
                new ServletServerHttpResponse(validRes),
                wsHandler,
                attrs);
        assertTrue(accepted);
        assertEquals("EMP002", attrs.get(JwtHandshakeInterceptor.ATTR_USERNAME));
        assertEquals("NHAN_VIEN_KHO", attrs.get(JwtHandshakeInterceptor.ATTR_ROLE));

        MockHttpServletRequest cookieReq = new MockHttpServletRequest("GET", "/ws/events");
        cookieReq.setCookies(new jakarta.servlet.http.Cookie("techwms_token", "valid-jwt"));
        MockHttpServletResponse cookieRes = new MockHttpServletResponse();
        Map<String, Object> cookieAttrs = new HashMap<>();
        boolean cookieAccepted = interceptor.beforeHandshake(
                new ServletServerHttpRequest(cookieReq),
                new ServletServerHttpResponse(cookieRes),
                wsHandler,
                cookieAttrs);
        assertTrue(cookieAccepted);
        assertEquals("EMP002", cookieAttrs.get(JwtHandshakeInterceptor.ATTR_USERNAME));
        assertEquals("NHAN_VIEN_KHO", cookieAttrs.get(JwtHandshakeInterceptor.ATTR_ROLE));
    }
}
