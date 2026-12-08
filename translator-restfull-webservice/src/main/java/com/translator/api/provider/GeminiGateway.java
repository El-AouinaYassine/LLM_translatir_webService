package com.translator.api.provider;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.json.Json;
import jakarta.json.JsonArray;
import jakarta.json.JsonObject;
import jakarta.json.JsonReader;

import java.io.IOException;
import java.io.StringReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.logging.Logger;

/**
 * HTTP gateway that sends prompt completions to the Google Gemini REST API.
 */
@ApplicationScoped
public class GeminiGateway implements LlmGateway {

    private static final Logger LOG = Logger.getLogger(GeminiGateway.class.getName());
    private static final String DEFAULT_MODEL = "gemini-3.5-flash";
    private static final String BASE_ENDPOINT =
            "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent";
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(20);
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(60);

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(CONNECT_TIMEOUT)
            .build();

    @Override
    public String complete(String prompt) {
        String apiKey = resolveApiKey();
        String model = resolveModel();

        LOG.info(() -> "Dispatching translation request using model: " + model);

        JsonObject payload = buildRequestPayload(prompt);
        HttpRequest request = buildHttpRequest(model, apiKey, payload);
        String rawResponse = executeRequest(request);

        return extractOutputText(rawResponse);
    }

    private String resolveApiKey() {
        String key = System.getenv("GEMINI_API_KEY");
        if (key == null || key.isBlank()) {
            LOG.severe("GEMINI_API_KEY environment variable is not configured");
            throw new IllegalStateException("Missing GEMINI_API_KEY environment variable");
        }
        return key;
    }

    private String resolveModel() {
        String configured = System.getenv("GEMINI_MODEL");
        return (configured == null || configured.isBlank()) ? DEFAULT_MODEL : configured;
    }

    private JsonObject buildRequestPayload(String prompt) {
        JsonObject part = Json.createObjectBuilder()
                .add("text", prompt)
                .build();
        JsonObject content = Json.createObjectBuilder()
                .add("parts", Json.createArrayBuilder().add(part))
                .build();
        return Json.createObjectBuilder()
                .add("contents", Json.createArrayBuilder().add(content))
                .build();
    }

    private HttpRequest buildHttpRequest(String model, String apiKey, JsonObject payload) {
        URI endpoint = URI.create(BASE_ENDPOINT.formatted(model));
        return HttpRequest.newBuilder()
                .uri(endpoint)
                .timeout(REQUEST_TIMEOUT)
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(payload.toString()))
                .build();
    }

    private String executeRequest(HttpRequest request) {
        try {
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            int status = response.statusCode();
            LOG.info(() -> "Gemini API responded with status " + status);

            if (status < 200 || status >= 300) {
                throw new TranslationProviderException("Gemini API returned HTTP status " + status);
            }
            return response.body();
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new TranslationProviderException("Interrupted while waiting for Gemini response", ex);
        } catch (IOException ex) {
            throw new TranslationProviderException("Failed to reach Gemini API", ex);
        }
    }

    private String extractOutputText(String responseBody) {
        try (JsonReader reader = Json.createReader(new StringReader(responseBody))) {
            JsonObject root = reader.readObject();
            JsonArray candidates = root.getJsonArray("candidates");
            if (candidates == null || candidates.isEmpty()) {
                throw new TranslationProviderException("No translation candidates returned by Gemini");
            }

            JsonArray parts = candidates.getJsonObject(0)
                    .getJsonObject("content")
                    .getJsonArray("parts");

            StringBuilder output = new StringBuilder();
            for (int i = 0; i < parts.size(); i++) {
                JsonObject part = parts.getJsonObject(i);
                if (part.containsKey("text")) {
                    output.append(part.getString("text"));
                }
            }

            String cleaned = output.toString().trim();
            if (cleaned.isEmpty()) {
                throw new TranslationProviderException("Gemini returned blank translation text");
            }
            return cleaned;
        }
    }
}
