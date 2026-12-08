import { categoryColor } from "./categories.js";
import { Icon } from "./icons.jsx";
import { formatWhole } from "./money.js";

export default function CutsPanel({ scenario, summary, advice, adviceBusy, adviceError, onAdvice }) {
  if (!scenario) return null;
  const adviceScenario = advice?.scenarios.find((s) => s.savePct === scenario.savePct);
  const tips = adviceScenario?.tips ?? [];
  const spentBy = Object.fromEntries(summary.byCategory.map((c) => [c.key, c.spentCents]));

  return (
    <section className="card" aria-labelledby="cuts-title">
      <div className="card-head">
        <div>
          <h2 id="cuts-title">Where to cut for {scenario.savePct}%</h2>
          <p className="muted">Essentials (rent, bills, groceries, transport, health) are never cut.</p>
        </div>
      </div>

      {scenario.alreadyMet ? (
        <p className="good-note"><Icon name="check" size={18} /> You're already on track for {scenario.savePct}%. Keep it up.</p>
      ) : scenario.cuts.length === 0 ? (
        <p className="muted">There's nothing flexible left to cut yet. Log more spending to get a plan.</p>
      ) : (
        <>
          <ul className="cuts">
            {scenario.cuts.map((c) => {
              const spent = spentBy[c.key] || 0;
              const keep = Math.max(spent - c.cutCents, 0);
              const keepPct = spent > 0 ? (keep / spent) * 100 : 0;
              return (
                <li key={c.key}>
                  <div className="cut-head">
                    <span className="cat-chip"><span className="dot" style={{ background: categoryColor(c.key) }} aria-hidden="true" />{c.label}</span>
                    <span><strong>Cut {formatWhole(c.cutCents)}</strong> <span className="muted">({c.pctOfCategory}% of {formatWhole(spent)})</span></span>
                  </div>
                  <div className="cut-bar" role="img" aria-label={`Keep ${formatWhole(keep)}, trim ${formatWhole(c.cutCents)}`}>
                    <span className="keep" style={{ width: `${keepPct}%` }} />
                    <span className="trim" style={{ width: `${100 - keepPct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <ul className="legend"><li><span className="swatch keep" aria-hidden="true" />Keep</li><li><span className="swatch trim" aria-hidden="true" />Trim</li></ul>
          {scenario.uncoveredCents > 0 && (
            <p className="warn-note">{formatWhole(scenario.uncoveredCents)} of this goal can't come from flexible categories. It would need a change to essentials or a higher pay.</p>
          )}
        </>
      )}

      <div className="coach">
        <div className="coach-head">
          <span className="kpi-icon tone-violet"><Icon name="sparkles" size={18} /></span>
          <div>
            <h3>AI savings coach</h3>
            <p className="muted">{advice ? (advice.adviceSource === "ai" ? "Written by Claude from your numbers." : "Rule-based tips (no AI key set).") : "Plain-language tips on what to change."}</p>
          </div>
          <button type="button" className="btn-outline" onClick={onAdvice} disabled={adviceBusy}>
            {adviceBusy ? "Thinking..." : advice ? "Refresh" : "Get advice"}
          </button>
        </div>
        {adviceError && <p className="form-error" role="alert">{adviceError}</p>}
        {advice && (
          <div aria-live="polite">
            {advice.overview && <p className="overview">{advice.overview}</p>}
            {tips.length > 0 && <ul className="tips">{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>}
          </div>
        )}
      </div>
    </section>
  );
}
