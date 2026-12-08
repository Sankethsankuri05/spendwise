package dev.spendwise.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:itest;DB_CLOSE_DELAY=-1",
        "advisor.service.url="
})
@AutoConfigureMockMvc
class BudgetApiIntegrationTest {

    private static final String MONTH = "2024-02"; // a past month, so every day counts as elapsed

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    private JsonNode send(MockHttpServletRequestBuilder request, int expectedStatus) throws Exception {
        String body = mvc.perform(request).andExpect(status().is(expectedStatus))
                .andReturn().getResponse().getContentAsString();
        return body.isBlank() ? null : mapper.readTree(body);
    }

    private JsonNode addExpense(String date, String category, long cents) throws Exception {
        return send(post("/api/expenses").contentType(MediaType.APPLICATION_JSON).content(
                "{\"date\":\"%s\",\"category\":\"%s\",\"amountCents\":%d,\"note\":\"test\"}"
                        .formatted(date, category, cents)), 201);
    }

    @Test
    void trackingSpendingProducesSummaryAndSavingsPlan() throws Exception {
        send(put("/api/months/" + MONTH + "/income").contentType(MediaType.APPLICATION_JSON)
                .content("{\"incomeCents\":400000}"), 204);
        addExpense("2024-02-01", "RENT", 150_000);
        addExpense("2024-02-04", "GROCERIES", 40_000);
        addExpense("2024-02-10", "EATING_OUT", 60_000);
        addExpense("2024-02-20", "SHOPPING", 40_000);

        JsonNode summary = send(get("/api/months/" + MONTH + "/summary"), 200);
        assertThat(summary.get("spentCents").asLong()).isEqualTo(290_000);
        assertThat(summary.get("savedCents").asLong()).isEqualTo(110_000);
        assertThat(summary.get("byCategory").get(0).get("key").asText()).isEqualTo("RENT");
        assertThat(summary.get("daily")).hasSize(29);

        JsonNode plan = send(get("/api/months/" + MONTH + "/plan?targets=20,30"), 200);
        assertThat(plan.get("adviceSource").asText()).isEqualTo("none");
        JsonNode met = plan.get("scenarios").get(0);
        JsonNode short30 = plan.get("scenarios").get(1);
        assertThat(met.get("alreadyMet").asBoolean()).isTrue();
        assertThat(short30.get("shortfallCents").asLong()).isEqualTo(10_000);
        assertThat(short30.get("cuts").get(0).get("key").asText()).isEqualTo("EATING_OUT");
        assertThat(short30.get("cuts").get(0).get("cutCents").asLong()).isEqualTo(6_000);
        assertThat(short30.get("cuts").get(1).get("cutCents").asLong()).isEqualTo(4_000);
    }

    @Test
    void expensesCanBeListedAndDeleted() throws Exception {
        JsonNode created = addExpense("2024-03-05", "TRAVEL", 12_345);
        long id = created.get("id").asLong();
        assertThat(created.get("categoryLabel").asText()).isEqualTo("Travel");

        JsonNode list = send(get("/api/months/2024-03/expenses"), 200);
        assertThat(list).hasSize(1);

        send(delete("/api/expenses/" + id), 204);
        send(delete("/api/expenses/" + id), 404);
    }

    @Test
    void badInputGetsAClearError() throws Exception {
        send(get("/api/months/not-a-month/summary"), 400);
        send(get("/api/months/2024-05/plan"), 400); // no pay set for that month
        send(post("/api/expenses").contentType(MediaType.APPLICATION_JSON)
                .content("{\"date\":\"2024-05-01\",\"category\":\"RENT\",\"amountCents\":0}"), 400);
    }
}
