package com.translator.api.config;

import jakarta.annotation.Priority;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.container.PreMatching;
import jakarta.ws.rs.core.MultivaluedMap;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;

import java.util.List;

/**
 * Handles CORS preflight requests and attaches local-origin CORS headers to API responses.
 */
@Provider
@PreMatching
@Priority(Priorities.AUTHENTICATION - 100)
public class CorsResponseFilter implements ContainerRequestFilter, ContainerResponseFilter {

    private static final List<String> ALLOWED_ORIGIN_PREFIXES = List.of(
            "http://localhost:",
            "http://127.0.0.1:"
    );

    @Override
    public void filter(ContainerRequestContext requestContext) {
        boolean isPreflight = "OPTIONS".equalsIgnoreCase(requestContext.getMethod())
                && requestContext.getHeaderString("Origin") != null;
        if (isPreflight) {
            requestContext.abortWith(Response.noContent().build());
        }
    }

    @Override
    public void filter(ContainerRequestContext requestContext, ContainerResponseContext responseContext) {
        String origin = requestContext.getHeaderString("Origin");
        if (!isAllowedOrigin(origin)) {
            return;
        }

        MultivaluedMap<String, Object> headers = responseContext.getHeaders();
        headers.putSingle("Access-Control-Allow-Origin", origin);
        headers.putSingle("Vary", "Origin");
        headers.putSingle("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        headers.putSingle("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept");
        headers.putSingle("Access-Control-Max-Age", "600");
    }

    private static boolean isAllowedOrigin(String origin) {
        if (origin == null) {
            return false;
        }
        return ALLOWED_ORIGIN_PREFIXES.stream().anyMatch(origin::startsWith);
    }
}
