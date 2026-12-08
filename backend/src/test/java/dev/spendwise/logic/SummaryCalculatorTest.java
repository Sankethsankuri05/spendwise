package dev.spendwise.logic;

import static org.assertj.core.api.Assertions.assertThat;

import dev.spendwise.logic.SummaryCalculator.Entry;
import dev.spendwise.logic.SummaryCalculator.MonthSummary;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.junit.jupiter.api.Test;

class SummaryCalculatorTest {

    private final List<Entry> entries = List.of(
            new Entry(LocalDate.of(2026, 12, 2), Category.RENT, 150_000),
            new Entry(LocalDate.of(2026, 12, 2), Category.EATING_OUT, 2_000),
            new Entry(LocalDate.of(2026, 12, 5), Category.EATING_OUT, 3_000),
            new Entry(LocalDate.of(2026, 11, 30), Category.SHOPPING, 99_999)); // other month, ignored

    @Test
    void totalsSavingsRateAndCategoryOrder() {
        MonthSummary s = SummaryCalculator.build(YearMonth.of(2026, 12), 400_000, entries, LocalDate.of(2026, 12, 10));
        assertThat(s.spentCents()).isEqualTo(155_000);
        assertThat(s.savedCents()).isEqualTo(245_000);
        assertThat(s.savingsRatePct()).isEqualTo(61.3);
        assertThat(s.byCategory().get(0).key()).isEqualTo("RENT");
        assertThat(s.byCategory().get(1).spentCents()).isEqualTo(5_000);
    }

    @Test
    void dailySeriesIsCumulativeUntilTodayThenNull() {
        MonthSummary s = SummaryCalculator.build(YearMonth.of(2026, 12), 400_000, entries, LocalDate.of(2026, 12, 10));
        assertThat(s.daily()).hasSize(31);
        assertThat(s.daily().get(4).cumulativeCents()).isEqualTo(155_000);
        assertThat(s.daily().get(9).cumulativeCents()).isEqualTo(155_000);
        assertThat(s.daily().get(10).cumulativeCents()).isNull();
        // rent (150,000) is counted once; only the 5,000 of day-to-day spending is scaled by 31/10
        assertThat(s.projectedSpendCents()).isEqualTo(150_000L + 5_000L * 31 / 10);
    }

    @Test
    void pastMonthsAreFullyElapsedAndFutureMonthsAreNot() {
        MonthSummary past = SummaryCalculator.build(YearMonth.of(2026, 11), 300_000, entries, LocalDate.of(2026, 12, 10));
        assertThat(past.daysElapsed()).isEqualTo(30);
        assertThat(past.spentCents()).isEqualTo(99_999);
        MonthSummary future = SummaryCalculator.build(YearMonth.of(2027, 1), 300_000, entries, LocalDate.of(2026, 12, 10));
        assertThat(future.daysElapsed()).isZero();
        assertThat(future.projectedSpendCents()).isZero();
    }
}
