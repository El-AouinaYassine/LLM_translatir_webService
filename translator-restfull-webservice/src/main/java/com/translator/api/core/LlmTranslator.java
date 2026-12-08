package com.translator.api.core;

/**
 * Contract for translating text between a source and target language.
 */
public interface LlmTranslator {

    String translate(String text, String sourceLanguage, String targetLanguage);
}
