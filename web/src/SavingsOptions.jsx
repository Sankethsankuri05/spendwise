import { formatWhole } from "./money.js";

export default function SavingsOptions({ plan, targets, selected, onSelect, custom, onCustom, customPct }) {
  return (
    <section className="card" aria-labelledby="options-title">
      <div className="card-head">
        <div>
          <h2 id="options-title">Pick a savings goal</h2>
          <p className="muted">See what each goal means for this month.</p>
        </div>
        <label className="custom-goal">
          Custom %
          <input inputMode="numeric" value={custom} onChange={(e) => onCustom(e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="25" />
        </label>
      </div>
      {custom && customPct === null && <p className="field-error">Use a whole number from 1 to 60.</p>}
      <div className="options">
        {targets.map((pct) => {
          const s = plan?.scenarios.find((x) => x.savePct === pct);
          return (
            <button key={pct} type="button" className={`option${pct === selected ? " on" : ""}`} aria-pressed={pct === selected} onClick={() => onSelect(pct)}>
              <span className="option-pct">{pct}%</span>
              <span className="option-line">Save {s ? formatWhole(s.targetSavingsCents) : "-"}</span>
              <span className="option-sub">
                {!s ? "..." : s.alreadyMet ? "Already on track" : s.uncoveredCents > 0
                  ? `Cut ${formatWhole(s.shortfallCents)} (${formatWhole(s.uncoveredCents)} can't come from flexible areas)`
                  : `Cut ${formatWhole(s.shortfallCents)}`}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
