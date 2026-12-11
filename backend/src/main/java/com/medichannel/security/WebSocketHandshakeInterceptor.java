package com.medichannel.security;

import lombok.RequiredArgsConstructor;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class WebSocketHandshakeInterceptor implements HandshakeInterceptor {
    private final WebSocketTicketService ticketService;

    @Override
    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response,
                                   WebSocketHandler wsHandler, Map<String, Object> attributes) {
        String query = request.getURI().getRawQuery();
        String ticket = null;
        if (query != null) {
            for (String pair : query.split("&")) {
                String[] parts = pair.split("=", 2);
                if (parts.length == 2 && "ticket".equals(parts[0])) {
                    ticket = URLDecoder.decode(parts[1], StandardCharsets.UTF_8);
                    break;
                }
            }
        }
        if (ticket != null) {
            WebSocketTicketService.TicketPrincipal principal = ticketService.consume(ticket);
            if (principal == null) return false;
            attributes.put("wsUserId", principal.userId());
            attributes.put("wsRole", principal.role());
        }
        // A connection without a ticket may observe public session queue topics only.
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response,
                               WebSocketHandler wsHandler, Exception exception) { }
}
