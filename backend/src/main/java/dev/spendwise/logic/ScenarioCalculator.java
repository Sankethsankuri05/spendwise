package dev.spendwise.logic;

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * "What if I want to save X% of my pay?" Works out how much is missing and spreads the cuts
 * across flexible categories in proportion to how much was spent in each. No category is asked
 * to drop by more than half, so the plan stays realistic. All amounts are integer cents.
 */
public final class ScenarioCalculator {

    /** A category can be cut by at most this share of what was spent in it. */
    public static final int MAX_CUT_PERCENT = 50;

    public record CategorySpend(String key, long spentCents, boolean essential) {
    }

    public record Cut(String key, long cutCents, double pctOfCategory) {
    }

    public record Scenario(int savePct, long targetSavingsCents, long currentSavingsCents, long shortfallCents,
                           boolean alreadyMet, long uncoveredCents, List<Cut> cuts) {
    }

    private ScenarioCalculator() {
    }

    public static Scenario compute(int savePct, long incomeCents, List<CategorySpend> spending) {
        if (incomeCents <= 0) {
            throw new IllegalArgumentException("Set your pay for this month first");
        }
        if (savePct < 1 || savePct > 100) {
            throw new IllegalArgumentException("Savings goal must be between 1% and 100%");
        }

        long spent = spending.stream().mapToLong(CategorySpend::spentCents).sum();
        long target = incomeCents * savePct / 100;
        long current = incomeCents - spent;
        long shortfall = Math.max(0, target - current);
        if (shortfall == 0) {
            return new Scenario(savePct, target, current, 0, true, 0, List.of());
        }

        List<CategorySpend> flexible = spending.stream()
                .filter(c -> !c.essential() && c.spentCents() > 0)
                .sorted(Comparator.comparingLong(CategorySpend::spentCents).reversed())
                .toList();
        int n = flexible.size();
        long[] cap = new long[n];
        long[] cut = new long[n];
        for (int i = 0; i < n; i++) {
            cap[i] = flexible.get(i).spentCents() * MAX_CUT_PERCENT / 100;
        }

        // Water-filling: share what is left in proportion to spending, clamp at each cap, repeat.
        long remaining = shortfall;
        while (remaining > 0) {
            List<Integer> active = new ArrayList<>();
            long weight = 0;
            for (int i = 0; i < n; i++) {
                if (cut[i] < cap[i]) {
                    active.add(i);
                    weight += flexible.get(i).spentCents();
                }
            }
            if (active.isEmpty()) {
                break;
            }
            long allocated = 0;
            for (int i : active) {
                long share = BigInteger.valueOf(remaining).multiply(BigInteger.valueOf(flexible.get(i).spentCents()))
                        .divide(BigInteger.valueOf(weight)).longValueExact();
                long take = Math.min(share, cap[i] - cut[i]);
                cut[i] += take;
                allocated += take;
            }
            if (allocated == 0) { // fewer cents left than categories: hand them out one by one
                for (int i : active) {
                    if (remaining == 0) {
                        break;
                    }
                    cut[i]++;
                    remaining--;
                }
                break;
            }
            remaining -= allocated;
        }

        List<Cut> cuts = new ArrayList<>();
        long covered = 0;
        for (int i = 0; i < n; i++) {
            if (cut[i] > 0) {
                covered += cut[i];
                double pct = Math.round(cut[i] * 1000.0 / flexible.get(i).spentCents()) / 10.0;
                cuts.add(new Cut(flexible.get(i).key(), cut[i], pct));
            }
        }
        cuts.sort(Comparator.comparingLong(Cut::cutCents).reversed());
        return new Scenario(savePct, target, current, shortfall, false, shortfall - covered, cuts);
    }
}
