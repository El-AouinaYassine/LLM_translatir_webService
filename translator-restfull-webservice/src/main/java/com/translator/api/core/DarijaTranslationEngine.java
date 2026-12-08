package com.translator.api.core;

import com.translator.api.provider.LlmGateway;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

/**
 * Default translation engine orchestrating prompt creation and LLM completion.
 */
@ApplicationScoped
public class DarijaTranslationEngine implements LlmTranslator {

    @Inject
    private LlmGateway gateway;

    @Override
    public String translate(String text, String sourceLanguage, String targetLanguage) {
        String prompt = PromptTemplate.formatTranslationPrompt(sourceLanguage, targetLanguage, text);
        return gateway.complete(prompt);
    }
}
