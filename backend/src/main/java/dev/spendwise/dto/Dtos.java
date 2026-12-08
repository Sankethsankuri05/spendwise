package dev.spendwise.dto;

import dev.spendwise.logic.Category;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

/** Request and response shapes for the REST API. Money is always integer cents. */
public final class Dtos {

    private Dtos() {
    }

    public record IncomeRequest(@PositiveOrZero @Max(100_000_000_000L) long incomeCents) {
    }

    public record ExpenseRequest(
            @NotNull LocalDate date,
            @NotNull Category category,
            @Positive @Max(1_000_000_000L) long amountCents,
            @Size(max = 60) String note) {
    }

    public record ExpenseDto(Long id, LocalDate date, String category, String categoryLabel, long amountCents,
                             String note) {
    }

    public record CategoryDto(String key, String label, boolean essential) {
    }

    public record CutDto(String key, String label, long cutCents, double pctOfCategory) {
    }

    public record ScenarioDto(int savePct, long targetSavingsCents, long currentSavingsCents, long shortfallCents,
                              boolean alreadyMet, long uncoveredCents, List<CutDto> cuts, List<String> tips) {
    }

    /** adviceSource: "ai", "rules" or "none" (math only, advice not requested or advisor service unavailable). */
    public record PlanResponse(String month, long incomeCents, long spentCents, long savedCents, String adviceSource,
                               String overview, List<ScenarioDto> scenarios) {
    }

    public record ApiError(String message) {
    }
}
