package com.medichannel.entity;

import com.medichannel.security.AesGcmConverter;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "chat_messages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "appointment_id", nullable = false)
    private Appointment appointment;

    @Column(name = "sender_user_id", nullable = false)
    private Long senderUserId;

    @Column(name = "sender_role", nullable = false)
    private String senderRole;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "content", nullable = false, length = 2048)
    private String content;

    @Column(name = "sent_at", nullable = false)
    private Instant sentAt;
}