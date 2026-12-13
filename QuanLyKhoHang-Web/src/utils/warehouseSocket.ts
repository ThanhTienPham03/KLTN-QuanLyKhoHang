export type WebSocketStatus = 'disconnected' | 'connecting' | 'connected';

export interface WarehouseEventPayload {
  eventType: string;
  entityType: string;
  entityId?: number;
  referenceCode?: string;
  status?: string;
  message?: string;
  actorName?: string;
  actorUsername?: string;
  timestamp?: string;
}

export interface WarehouseSocketClientOptions {
  token?: string;
  onEvent: (event: WarehouseEventPayload) => void;
  onStatusChange?: (status: WebSocketStatus) => void;
  onReconnectGiveUp?: () => void;
}

/**
 * Kết nối WebSocket thuần tới Spring Boot (/api/ws/events) dùng HttpOnly Cookie (hoặc ?token=... nếu có) với auto-reconnect và heartbeat PING/PONG.
 */
export function createWarehouseSocketClient(options: WarehouseSocketClientOptions) {
  let ws: WebSocket | null = null;
  let closedByClient = false;
  let reconnectAttempts = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  const setStatus = (status: WebSocketStatus) => {
    options.onStatusChange?.(status);
  };

  const clearTimers = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  };

  const buildUrl = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const baseUrl = `${protocol}//${host}/api/ws/events`;
    return options.token ? `${baseUrl}?token=${encodeURIComponent(options.token)}` : baseUrl;
  };

  const connect = () => {
    if (closedByClient) return;
    clearTimers();
    setStatus('connecting');

    try {
      ws = new WebSocket(buildUrl());
    } catch {
      scheduleReconnect();
      return;
    }

    ws.onopen = () => {
      reconnectAttempts = 0;
      setStatus('connected');
      heartbeatTimer = setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          try {
            ws.send('PING');
          } catch {
            // ignore
          }
        }
      }, 25000);
    };

    ws.onmessage = (msgEvent) => {
      if (typeof msgEvent.data !== 'string') return;
      try {
        const parsed = JSON.parse(msgEvent.data);
        if (parsed?.type === 'PONG') return;
        if (parsed?.eventType) {
          options.onEvent(parsed as WarehouseEventPayload);
        }
      } catch {
        // Bỏ qua thông điệp không phải JSON
      }
    };

    ws.onerror = () => {
      // onclose sẽ xử lý reconnect
    };

    ws.onclose = () => {
      clearTimers();
      ws = null;
      if (closedByClient) {
        setStatus('disconnected');
      } else {
        if (reconnectAttempts >= 2) {
          options.onReconnectGiveUp?.();
        }
        setStatus('connecting');
        scheduleReconnect();
      }
    };
  };

  const scheduleReconnect = () => {
    if (closedByClient) return;
    const delayMs = Math.min(15000, 1000 * Math.pow(2, Math.min(reconnectAttempts, 4)));
    reconnectAttempts += 1;
    reconnectTimer = setTimeout(() => {
      connect();
    }, delayMs);
  };

  const disconnect = () => {
    closedByClient = true;
    clearTimers();
    if (ws) {
      try {
        ws.close(1000, 'Client disconnected');
      } catch {
        // ignore
      }
      ws = null;
    }
    setStatus('disconnected');
  };

  connect();

  return { disconnect };
}
