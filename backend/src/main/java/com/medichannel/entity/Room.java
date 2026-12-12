package com.medichannel.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "rooms")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Room {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "name", nullable = false, unique = true, length = 80) private String name;
    @Column(name = "location", length = 160) private String location;
    @Column(name = "is_active", nullable = false) private boolean active;
}
