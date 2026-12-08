package com.translator.api.provider;

/**
 * Unchecked exception raised when communicating with an upstream translation provider fails.
 */
public class TranslationProviderException extends RuntimeException {

    public TranslationProviderException(String message) {
        super(message);
    }

    public TranslationProviderException(String message, Throwable cause) {
        super(message, cause);
    }
}
