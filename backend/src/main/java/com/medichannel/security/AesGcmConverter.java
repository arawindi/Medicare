package com.medichannel.security;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

/** Stores nonce || ciphertext || 128-bit tag directly in PostgreSQL BYTEA. */
@Component
@Converter
public class AesGcmConverter implements AttributeConverter<String, byte[]> {
    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int IV_LENGTH = 12;
    private static final int TAG_BITS = 128;

    private final SecretKey secretKey;
    private final SecureRandom random = new SecureRandom();

    public AesGcmConverter(@Value("${app.security.aes-key}") String base64Key) {
        try {
            byte[] key = Base64.getDecoder().decode(base64Key);
            if (key.length != 32) throw new IllegalArgumentException("AES_ENCRYPTION_KEY must be Base64 for exactly 32 bytes");
            this.secretKey = new SecretKeySpec(key, "AES");
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("AES_ENCRYPTION_KEY must be a valid Base64-encoded 32-byte key", ex);
        }
    }

    @Override
    public byte[] convertToDatabaseColumn(String value) {
        if (value == null) return null;
        try {
            byte[] iv = new byte[IV_LENGTH];
            random.nextBytes(iv);
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.ENCRYPT_MODE, secretKey, new GCMParameterSpec(TAG_BITS, iv));
            byte[] ciphertextAndTag = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
            return ByteBuffer.allocate(iv.length + ciphertextAndTag.length).put(iv).put(ciphertextAndTag).array();
        } catch (Exception ex) {
            throw new IllegalStateException("Could not encrypt protected data", ex);
        }
    }

    @Override
    public String convertToEntityAttribute(byte[] stored) {
        if (stored == null) return null;
        if (stored.length < IV_LENGTH + 16) throw new IllegalStateException("Stored ciphertext is truncated");
        try {
            ByteBuffer buffer = ByteBuffer.wrap(stored);
            byte[] iv = new byte[IV_LENGTH];
            buffer.get(iv);
            byte[] ciphertextAndTag = new byte[buffer.remaining()];
            buffer.get(ciphertextAndTag);
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.DECRYPT_MODE, secretKey, new GCMParameterSpec(TAG_BITS, iv));
            return new String(cipher.doFinal(ciphertextAndTag), StandardCharsets.UTF_8);
        } catch (Exception ex) {
            throw new IllegalStateException("Could not decrypt protected data", ex);
        }
    }

    /** Utility for local setup only; prints a correctly sized key, never the configured key. */
    public static String generateKeyForEnvironment() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return Base64.getEncoder().encodeToString(bytes);
    }
}
