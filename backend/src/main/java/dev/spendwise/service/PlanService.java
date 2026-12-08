package dev.spendwise.service;

import dev.spendwise.dto.Dtos.CutDto;
import dev.spendwise.dto.Dtos.PlanResponse;
import dev.spendwise.dto.Dtos.ScenarioDto;
import dev.spendwise.logic.Category;
import dev.spendwise.logic.ScenarioCalculator;
import dev.spendwise.logic.ScenarioCalculator.CategorySpend;
import dev.spendwise.logic.ScenarioCalculator.Scenario;
import dev.spendwise.logic.SummaryCalculator.MonthSummary;
import dev.spendwise.service.AdvisorModels.AdvisorCategory;
import dev.spendwise.service.AdvisorModels.AdvisorRequest;
import dev.spendwise.service.AdvisorModels.AdvisorResponse;
import dev.spendwise.service.AdvisorModels.AdvisorScenario;
import dev.spendwise.service.AdvisorModels.ScenarioAdvice;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * Builds the "save 10% / 15% / 20%" plan. The Java code decides the numbers; the Python advisor
 * (Claude, or rules when no API key is set) only adds the wording, and only when asked.
 */
@Service
public class PlanService {

    private final BudgetService budget;
    private final AdvisorClient advisor;

    public PlanService(BudgetService budget, AdvisorClient advisor) {
        this.budget = budget;
        this.advisor = advisor;
    }

    public PlanResponse plan(String month, List<Integer> targets, boolean withAdvice) {
        if (targets == null || targets.isEmpty() || targets.size() > 5) {
            throw new IllegalArgumentException("Pick between one and five savings goals");
        }
        MonthSummary summary = budget.summary(month);
        if (summary.incomeCents() <= 0) {
            throw new IllegalArgumentException("Set your pay for this month first");
        }

        List<CategorySpend> spending = summary.byCategory().stream()
                .map(c -> new CategorySpend(c.key(), c.spentCents(), c.essential())).toList();
        List<Scenario> scenarios = targets.stream().distinct().sorted()
                .map(pct -> ScenarioCalculator.compute(pct, summary.incomeCents(), spending)).toList();

        AdvisorResponse advice = withAdvice ? advisor.advise(toAdvisorRequest(summary, scenarios)) : null;
        Map<Integer, List<String>> tips = advice == null || advice.scenarios() == null ? Map.of()
                : advice.scenarios().stream().filter(a -> a.tips() != null)
                        .collect(Collectors.toMap(ScenarioAdvice::savePct, ScenarioAdvice::tips, (a, b) -> a));

        List<ScenarioDto> dtos = scenarios.stream().map(s -> new ScenarioDto(s.savePct(), s.targetSavingsCents(),
                s.currentSavingsCents(), s.shortfallCents(), s.alreadyMet(), s.uncoveredCents(), toCutDtos(s),
                tips.getOrDefault(s.savePct(), List.of()))).toList();

        return new PlanResponse(summary.month(), summary.incomeCents(), summary.spentCents(), summary.savedCents(),
                advice == null ? "none" : advice.source(), advice == null ? null : advice.overview(), dtos);
    }

    private static List<CutDto> toCutDtos(Scenario s) {
        return s.cuts().stream()
                .map(c -> new CutDto(c.key(), Category.valueOf(c.key()).label(), c.cutCents(), c.pctOfCategory()))
                .toList();
    }

    private static AdvisorRequest toAdvisorRequest(MonthSummary summary, List<Scenario> scenarios) {
        List<AdvisorCategory> categories = summary.byCategory().stream()
                .map(c -> new AdvisorCategory(c.key(), c.label(), c.essential(), c.spentCents(), c.sharePct()))
                .toList();
        List<AdvisorScenario> advisorScenarios = scenarios.stream()
                .map(s -> new AdvisorScenario(s.savePct(), s.targetSavingsCents(), s.currentSavingsCents(),
                        s.shortfallCents(), s.alreadyMet(), s.uncoveredCents(), toCutDtos(s)))
                .toList();
        return new AdvisorRequest(summary.month(), summary.incomeCents(), summary.spentCents(), categories,
                advisorScenarios);
    }
}
