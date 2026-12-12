package com.medichannel.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

/** Deterministic HMAC-SHA256 lookup token stored as raw bytes in PostgreSQL BYTEA. */
@Service
public class HmacHashService {
    private final SecretKeySpec keySpec;

    public HmacHashService(@Value("${app.security.hmac-key}") String secret) {
        byte[] key = secret.getBytes(StandardCharsets.UTF_8);
        if (key.length < 32) throw new IllegalArgumentException("HMAC_SECRET_KEY must contain at least 32 UTF-8 bytes");
        this.keySpec = new SecretKeySpec(key, "HmacSHA256");
    }

    public byte[] hash(String value) {
        if (value == null) return null;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(keySpec);
            return mac.doFinal(value.trim().toLowerCase(java.util.Locale.ROOT).getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException("Could not hash lookup value", ex);
        }
    }
}
