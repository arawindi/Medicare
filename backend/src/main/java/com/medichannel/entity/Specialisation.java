package com.medichannel.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "specialisations")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Specialisation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "name", nullable = false, unique = true, length = 100) private String name;
    @Column(name = "description", columnDefinition = "text") private String description;
    @Column(name = "is_active", nullable = false) private boolean active;
}
