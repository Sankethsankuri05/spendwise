package dev.spendwise.service;

import dev.spendwise.service.AdvisorModels.AdvisorRequest;
import dev.spendwise.service.AdvisorModels.AdvisorResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Calls the Python advisor. Returns null when it is disabled or fails, so the app keeps working. */
@Component
public class AdvisorClient {

    private static final Logger log = LoggerFactory.getLogger(AdvisorClient.class);

    private final RestClient client;

    public AdvisorClient(@Value("${advisor.service.url:}") String baseUrl) {
        if (baseUrl == null || baseUrl.isBlank()) {
            this.client = null;
            return;
        }
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(1500);
        factory.setReadTimeout(35_000); // the AI call can take a few seconds
        this.client = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }

    public AdvisorResponse advise(AdvisorRequest request) {
        if (client == null) {
            return null;
        }
        try {
            return client.post().uri("/advise").body(request).retrieve().body(AdvisorResponse.class);
        } catch (RuntimeException ex) {
            log.warn("Advisor service unavailable: {}", ex.getMessage());
            return null;
        }
    }
}
