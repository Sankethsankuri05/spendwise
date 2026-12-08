package dev.spendwise.logic;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.spendwise.logic.ScenarioCalculator.CategorySpend;
import dev.spendwise.logic.ScenarioCalculator.Cut;
import dev.spendwise.logic.ScenarioCalculator.Scenario;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.Test;

class ScenarioCalculatorTest {

    private static CategorySpend spend(Category category, long cents) {
        return new CategorySpend(category.name(), cents, category.essential());
    }

    private final List<CategorySpend> typicalMonth = List.of(
            spend(Category.RENT, 150_000), spend(Category.GROCERIES, 40_000),
            spend(Category.EATING_OUT, 60_000), spend(Category.SHOPPING, 40_000));

    @Test
    void goalAlreadyMetNeedsNoCuts() {
        Scenario s = ScenarioCalculator.compute(20, 400_000, typicalMonth); // saved 110000, target 80000
        assertThat(s.alreadyMet()).isTrue();
        assertThat(s.cuts()).isEmpty();
    }

    @Test
    void shortfallIsSpreadAcrossFlexibleCategoriesInProportion() {
        Scenario s = ScenarioCalculator.compute(30, 400_000, typicalMonth); // target 120000, short 10000
        assertThat(s.shortfallCents()).isEqualTo(10_000);
        assertThat(s.uncoveredCents()).isZero();
        assertThat(s.cuts()).extracting(Cut::key, Cut::cutCents)
                .containsExactly(org.assertj.core.groups.Tuple.tuple("EATING_OUT", 6_000L),
                        org.assertj.core.groups.Tuple.tuple("SHOPPING", 4_000L));
    }

    @Test
    void noCategoryIsCutByMoreThanHalfAndTheRestIsReportedAsUncovered() {
        Scenario s = ScenarioCalculator.compute(50, 400_000, typicalMonth); // short 90000, can cover 50000
        assertThat(s.cuts()).allSatisfy(c -> assertThat(c.pctOfCategory()).isEqualTo(50.0));
        assertThat(s.uncoveredCents()).isEqualTo(40_000);
    }

    @Test
    void essentialsAreNeverCut() {
        Scenario s = ScenarioCalculator.compute(30, 400_000, List.of(spend(Category.RENT, 300_000)));
        assertThat(s.cuts()).isEmpty();
        assertThat(s.uncoveredCents()).isEqualTo(s.shortfallCents());
    }

    @Test
    void rejectsMissingPayOrBadPercent() {
        assertThatThrownBy(() -> ScenarioCalculator.compute(10, 0, typicalMonth))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> ScenarioCalculator.compute(0, 400_000, typicalMonth))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void cutsPlusUncoveredAlwaysEqualTheShortfall() {
        Random random = new Random(5);
        for (int run = 0; run < 1000; run++) {
            List<CategorySpend> list = new ArrayList<>();
            for (Category c : Category.values()) {
                if (random.nextInt(3) > 0) {
                    list.add(spend(c, 1 + random.nextInt(300_000)));
                }
            }
            Scenario s = ScenarioCalculator.compute(1 + random.nextInt(60), 100_000 + random.nextInt(900_000), list);
            if (!s.alreadyMet()) {
                long cut = s.cuts().stream().mapToLong(Cut::cutCents).sum();
                assertThat(cut + s.uncoveredCents()).isEqualTo(s.shortfallCents());
            }
        }
    }
}
