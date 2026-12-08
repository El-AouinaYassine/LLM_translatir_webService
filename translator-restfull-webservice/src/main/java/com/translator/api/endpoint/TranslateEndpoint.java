package com.translator.api.endpoint;

import com.translator.api.core.LlmTranslator;
import com.translator.api.model.TranslateInput;
import com.translator.api.model.TranslateOutput;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * REST resource exposing translation and health-check operations.
 */
@Path("/translator")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class TranslateEndpoint {

    private static final Logger LOG = Logger.getLogger(TranslateEndpoint.class.getName());
    private static final String DEFAULT_SOURCE_LANGUAGE = "English";
    private static final String DEFAULT_TARGET_LANGUAGE = "Moroccan Darija";

    @Inject
    private LlmTranslator translator;

    @POST
    @Path("/translate")
    @RolesAllowed("USER")
    public Response translate(TranslateInput input) {
        if (input == null || isBlank(input.getText())) {
            return plainTextError(Response.Status.BAD_REQUEST, "Text cannot be empty");
        }

        String sourceLang = defaultIfBlank(input.getSourceLanguage(), DEFAULT_SOURCE_LANGUAGE);
        String targetLang = defaultIfBlank(input.getTargetLanguage(), DEFAULT_TARGET_LANGUAGE);

        try {
            String translated = translator.translate(input.getText(), sourceLang, targetLang);
            TranslateOutput output = new TranslateOutput(
                    input.getText(),
                    translated,
                    sourceLang,
                    targetLang
            );
            return Response.ok(output).build();
        } catch (Exception ex) {
            LOG.log(Level.SEVERE, "Translation request failed", ex);
            return plainTextError(Response.Status.BAD_GATEWAY, "Translation service is temporarily unavailable");
        }
    }

    @GET
    @Path("/health")
    @Produces(MediaType.TEXT_PLAIN)
    public String health() {
        return "Translator API is running!";
    }

    private static Response plainTextError(Response.Status status, String message) {
        return Response.status(status)
                .entity(message)
                .type(MediaType.TEXT_PLAIN)
                .build();
    }

    private static String defaultIfBlank(String value, String fallback) {
        return isBlank(value) ? fallback : value;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
