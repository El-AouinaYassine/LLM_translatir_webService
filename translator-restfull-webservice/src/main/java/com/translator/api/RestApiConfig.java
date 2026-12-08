package com.translator.api;

import jakarta.ws.rs.ApplicationPath;
import jakarta.ws.rs.core.Application;

/**
 * JAX-RS application entry point mapping all REST endpoints under {@code /api}.
 */
@ApplicationPath("/api")
public class RestApiConfig extends Application {
}
