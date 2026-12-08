package com.translator.api.core;

/**
 * Formats structured translation instructions for the underlying language model.
 */
public final class PromptTemplate {

    private PromptTemplate() {
    }

    public static String formatTranslationPrompt(String sourceLanguage, String targetLanguage, String text) {
        return """
                Act as an expert translator.
                Convert the input below from %s into %s.

                Guidelines:
                - Keep the exact intended meaning and tone.
                - Output only the translated text with no extra commentary.
                - When translating into Moroccan Darija, write in Arabic script using natural everyday phrasing.

                Input:
                %s
                """.formatted(sourceLanguage, targetLanguage, text);
    }
}
