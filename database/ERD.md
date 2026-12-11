# MediChannel ERD

```mermaid
erDiagram
    USERS ||--o| PATIENTS : profile
    USERS ||--o| DOCTORS : staff_profile
    SPECIALISATIONS ||--o{ DOCTORS : classifies
    DOCTORS ||--o{ SESSIONS : conducts
    ROOMS o|--o{ SESSIONS : hosts
    USERS o|--o{ SESSIONS : creates
    SESSIONS ||--o{ APPOINTMENTS : contains
    PATIENTS ||--o{ APPOINTMENTS : books
    USERS o|--o{ APPOINTMENTS : books_for
    APPOINTMENTS ||--o| CONSULTATIONS : results_in
    DOCTORS ||--o{ CONSULTATIONS : treats
    CONSULTATIONS ||--o{ CHAT_MESSAGES : contains
    USERS ||--o{ CHAT_MESSAGES : sends
    USERS ||--o{ NOTIFICATIONS : receives
    SESSIONS o|--o{ NOTIFICATIONS : concerns
    APPOINTMENTS o|--o{ NOTIFICATIONS : concerns
    APPOINTMENTS ||--o| FEEDBACK : receives
    PATIENTS ||--o{ FEEDBACK : writes
    DOCTORS ||--o{ FEEDBACK : rated
    USERS o|--o{ FEEDBACK : moderates
    USERS ||--o{ NOTICES : publishes
    USERS o|--o{ AUDIT_LOGS : acts

    USERS {
        bigint id PK
        account_role role
        bytea full_name_enc
        bytea email_enc
        bytea email_hmac UK
        bytea nic_enc
        bytea nic_hmac UK
        varchar password_hash
        boolean is_active
    }
    PATIENTS {
        bigint user_id PK,FK
        varchar gender
    }
    SPECIALISATIONS {
        bigint id PK
        varchar name UK
    }
    DOCTORS {
        bigint id PK
        bigint user_id FK,UK
        bigint specialisation_id FK
        varchar slmc_registration_no UK
        bytea_array name_search_tokens
<<<<<<< Updated upstream
=======
        numeric default_fee_lkr
>>>>>>> Stashed changes
    }
    ROOMS {
        bigint id PK
        varchar name UK
    }
    SESSIONS {
        bigint id PK
        bigint doctor_id FK
        bigint room_id FK
        session_type session_type
        timestamptz starts_at
        smallint max_patients
        integer delay_minutes
        session_status status
    }
    APPOINTMENTS {
        bigint id PK
        bigint session_id FK
        bigint patient_id FK
        smallint appointment_number
        uuid booking_reference UK
        bytea reason_for_visit_enc
        appointment_status status
        payment_status payment_status
    }
    CONSULTATIONS {
        bigint id PK
        bigint appointment_id FK,UK
        bigint doctor_id FK
        bytea diagnosis_enc
        bytea advice_enc
        bytea prescription_enc
    }
    CHAT_MESSAGES {
        bigint id PK
        bigint consultation_id FK
        bigint sender_user_id FK
        bytea message_enc
    }
    NOTIFICATIONS {
        bigint id PK
        bigint user_id FK
        bigint session_id FK
        bigint appointment_id FK
        notification_type type
    }
    FEEDBACK {
        bigint id PK
        bigint appointment_id FK,UK
        bigint patient_id FK
        bigint doctor_id FK
        smallint rating
        bytea comment_enc
    }
    NOTICES {
        bigint id PK
        bigint created_by FK
        varchar title
        boolean is_published
    }
    AUDIT_LOGS {
        bigint id PK
        bigint actor_id FK
        varchar action
        inet ip_address
        timestamptz occurred_at
        jsonb details
    }
```

`o|` denotes an optional relationship. The database enforces core foreign keys and cardinality; role checks, ownership, WebSocket authorization, and field-level privacy are enforced by the Spring Boot service.