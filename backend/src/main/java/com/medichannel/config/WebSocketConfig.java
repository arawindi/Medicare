package com.medichannel.config;

import com.medichannel.security.WebSocketHandshakeInterceptor;
import com.medichannel.service.WebSocketSecurityService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    private static final Pattern CONSULTATION_DESTINATION = Pattern.compile("^/(?:topic|app)/consultations/(\\d+)(?:/(?:send|typing))?$");

    @Value("${app.cors.allowed-origin}")
    private String allowedOrigin;

    private final WebSocketSecurityService wsSecurityService;
    private final WebSocketHandshakeInterceptor handshakeInterceptor;

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws").addInterceptors(handshakeInterceptor).setAllowedOrigins(allowedOrigin);
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic", "/queue");
        registry.setApplicationDestinationPrefixes("/app");
        registry.setUserDestinationPrefix("/user");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (accessor == null) return message;

                if (StompCommand.CONNECT.equals(accessor.getCommand())) {
                    Map<String, Object> attrs = accessor.getSessionAttributes();
                    if (attrs != null && attrs.get("wsUserId") != null) {
                        Long userId = Long.valueOf(String.valueOf(attrs.get("wsUserId")));
                        String role = String.valueOf(attrs.get("wsRole"));
                        Authentication auth = new UsernamePasswordAuthenticationToken(
                                String.valueOf(userId), null,
                                List.of(new SimpleGrantedAuthority("ROLE_" + role)));
                        accessor.setUser(auth);
                    } // No bearer-token fallback: browser clients must use a short-lived, one-use ticket.

                }

                if (StompCommand.SUBSCRIBE.equals(accessor.getCommand()) || StompCommand.SEND.equals(accessor.getCommand())) {
                    String destination = accessor.getDestination();
                    if (destination != null && destination.startsWith("/user/") && accessor.getUser() == null) {
                        throw new AccessDeniedException("Authentication is required for private user destinations");
                    }
                    if (destination != null) {
                        Matcher matcher = CONSULTATION_DESTINATION.matcher(destination);
                        if (matcher.matches()) {
                            Long appointmentId = Long.valueOf(matcher.group(1));
                            Principal principal = accessor.getUser();
                            if (!wsSecurityService.canAccessConsultation(principal, appointmentId)) {
                                throw new AccessDeniedException("Not authorised for this consultation");
                            }
                        } else if (StompCommand.SEND.equals(accessor.getCommand()) && destination.startsWith("/app/")) {
                            throw new AccessDeniedException("Unsupported WebSocket destination");
                        }
                        if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())
                                && destination.startsWith("/topic/consultations/") && !matcher.matches()) {
                            throw new AccessDeniedException("Invalid consultation subscription");
                        }
                        if (StompCommand.SEND.equals(accessor.getCommand()) && destination.startsWith("/app/consultations/")) {
                            if (accessor.getUser() == null) throw new AccessDeniedException("Authentication is required");
                        }
                    }
                }
                return message;
            }
        });
    }
}
