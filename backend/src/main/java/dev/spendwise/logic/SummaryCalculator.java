package dev.spendwise.logic;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/** Builds the month overview the dashboard charts are drawn from. */
public final class SummaryCalculator {

    public record Entry(LocalDate date, Category category, long amountCents) {
    }

    public record CategoryTotal(String key, String label, boolean essential, long spentCents, double sharePct) {
    }

    /** cumulativeCents is null for days that have not happened yet. */
    public record DayTotal(String date, long spentCents, Long cumulativeCents) {
    }

    public record MonthSummary(String month, long incomeCents, long spentCents, long savedCents,
                               double savingsRatePct, int daysInMonth, int daysElapsed, long projectedSpendCents,
                               List<CategoryTotal> byCategory, List<DayTotal> daily) {
    }

    private SummaryCalculator() {
    }

    public static MonthSummary build(YearMonth month, long incomeCents, List<Entry> entries, LocalDate today) {
        int daysInMonth = month.lengthOfMonth();
        int elapsed = today.isAfter(month.atEndOfMonth()) ? daysInMonth
                : today.isBefore(month.atDay(1)) ? 0 : today.getDayOfMonth();

        long[] perDay = new long[daysInMonth + 1];
        Map<Category, Long> perCategory = new EnumMap<>(Category.class);
        long spent = 0;
        long fixedSpent = 0;
        for (Entry entry : entries) {
            if (!YearMonth.from(entry.date()).equals(month)) {
                continue;
            }
            perDay[entry.date().getDayOfMonth()] += entry.amountCents();
            perCategory.merge(entry.category(), entry.amountCents(), Long::sum);
            spent += entry.amountCents();
            if (entry.category().fixedMonthly()) {
                fixedSpent += entry.amountCents();
            }
        }

        List<CategoryTotal> byCategory = new ArrayList<>();
        for (Map.Entry<Category, Long> e : perCategory.entrySet()) {
            double share = Math.round(e.getValue() * 1000.0 / spent) / 10.0;
            byCategory.add(new CategoryTotal(e.getKey().name(), e.getKey().label(), e.getKey().essential(),
                    e.getValue(), share));
        }
        byCategory.sort(Comparator.comparingLong(CategoryTotal::spentCents).reversed());

        List<DayTotal> daily = new ArrayList<>();
        long running = 0;
        for (int day = 1; day <= daysInMonth; day++) {
            running += perDay[day];
            daily.add(new DayTotal(month.atDay(day).toString(), perDay[day], day <= elapsed ? running : null));
        }

        long saved = incomeCents - spent;
        double rate = incomeCents > 0 ? Math.round(saved * 1000.0 / incomeCents) / 10.0 : 0;
        // Rent and bills are paid once, so only the day-to-day spending is scaled up to the end of the month.
        long projected = elapsed > 0 ? fixedSpent + (spent - fixedSpent) * daysInMonth / elapsed : 0;
        return new MonthSummary(month.toString(), incomeCents, spent, saved, rate, daysInMonth, elapsed, projected,
                byCategory, daily);
    }
}
