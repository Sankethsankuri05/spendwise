package dev.spendwise.service;

import dev.spendwise.dto.Dtos.CutDto;
import java.util.List;

/** Wire format shared with the Python advisor service. */
public final class AdvisorModels {

    private AdvisorModels() {
    }

    public record AdvisorCategory(String key, String label, boolean essential, long spentCents, double sharePct) {
    }

    public record AdvisorScenario(int savePct, long targetSavingsCents, long currentSavingsCents,
                                  long shortfallCents, boolean alreadyMet, long uncoveredCents, List<CutDto> cuts) {
    }

    public record AdvisorRequest(String month, long incomeCents, long spentCents, List<AdvisorCategory> categories,
                                 List<AdvisorScenario> scenarios) {
    }

    public record ScenarioAdvice(int savePct, List<String> tips) {
    }

    public record AdvisorResponse(String source, String overview, List<ScenarioAdvice> scenarios) {
    }
}
