import { Icon } from "./icons.jsx";
import { clamp, formatWhole, monthLabel } from "./money.js";

const R = 54;
const C = 2 * Math.PI * R;

export default function Hero({ summary, scenario, targets, selected, onSelect }) {
  const hasPay = summary.incomeCents > 0;
  const saved = summary.savedCents;
  const target = scenario?.targetSavingsCents ?? 0;
  const progress = hasPay && target > 0 ? clamp(saved / target, 0, 1) : 0;

  let status;
  if (!hasPay) status = "Add your pay to see your goal";
  else if (!scenario) status = "Working out your goal...";
  else if (scenario.alreadyMet) status = `On track to save ${scenario.savePct}%`;
  else status = `Trim ${formatWhole(scenario.shortfallCents)} to reach ${scenario.savePct}%`;

  return (
    <section className="hero" aria-label="Savings summary">
      <div className="hero-main">
        <p className="hero-label">{saved < 0 ? "Over your pay in" : "Left to save in"} {monthLabel(summary.month)}</p>
        <p className="hero-value">{hasPay ? formatWhole(Math.abs(saved)) : "-"}</p>
        <p className="hero-chip">
          <Icon name={scenario?.alreadyMet ? "check" : "target"} size={16} />
          {status}
        </p>
        <div className="goal-pills" role="radiogroup" aria-label="Savings goal">
          <span className="goal-label">Goal</span>
          {targets.map((pct) => (
            <button
              key={pct}
              type="button"
              role="radio"
              aria-checked={pct === selected}
              className={pct === selected ? "pill on" : "pill"}
              onClick={() => onSelect(pct)}
            >
              {pct}%
            </button>
          ))}
        </div>
      </div>
      <div className="hero-ring">
        <svg viewBox="0 0 140 140" role="img" aria-label={`${Math.round(progress * 100)}% of your ${scenario?.savePct ?? ""}% goal reached`}>
          <circle cx="70" cy="70" r={R} className="ring-track" />
          <circle
            cx="70" cy="70" r={R} className="ring-fill"
            strokeDasharray={`${progress * C} ${C}`} transform="rotate(-90 70 70)"
          />
        </svg>
        <div className="ring-text">
          <strong>{hasPay ? `${Math.round(progress * 100)}%` : "-"}</strong>
          <span>of goal</span>
        </div>
      </div>
    </section>
  );
}
