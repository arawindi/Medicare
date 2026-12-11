package com.medichannel.entity;

import com.medichannel.security.AesGcmConverter;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "chat_messages")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ChatMessage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "consultation_id", nullable = false)
    private Consultation consultation;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_user_id", nullable = false)
    private User sender;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "message_enc", nullable = false, columnDefinition = "bytea")
    private String content;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant sentAt;
}
