package com.translator.api.provider;

/**
 * Abstraction over an external LLM completion backend.
 */
public interface LlmGateway {

    String complete(String prompt);
}
