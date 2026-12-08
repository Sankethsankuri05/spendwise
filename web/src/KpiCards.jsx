import { useEffect, useState } from "react";
import { Icon } from "./icons.jsx";
import { formatWhole, toCents } from "./money.js";

function Sparkline({ daily }) {
  const points = daily.filter((d) => d.cumulativeCents !== null).map((d) => d.cumulativeCents);
  if (points.length < 2) return null;
  const max = Math.max(...points, 1);
  const w = 120;
  const h = 36;
  const path = points
    .map((v, i) => `${i === 0 ? "M" : "L"}${((i / (points.length - 1)) * w).toFixed(1)},${(h - 3 - (v / max) * (h - 6)).toFixed(1)}`)
    .join(" ");
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      <path d={path} fill="none" />
    </svg>
  );
}

function PayCard({ summary, onSetIncome }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setText(summary.incomeCents ? String(summary.incomeCents / 100) : "");
    setError("");
  }, [summary.month, summary.incomeCents]);

  function commit() {
    const cents = toCents(text || "0");
    if (cents === null) {
      setError("Enter your pay as a number, like 4500.");
      return;
    }
    setError("");
    if (cents !== summary.incomeCents) onSetIncome(cents);
  }

  return (
    <div className="kpi">
      <span className="kpi-icon tone-blue"><Icon name="wallet" size={18} /></span>
      <label htmlFor="pay" className="kpi-label">Pay this month</label>
      <div className="pay-field">
        <span aria-hidden="true">$</span>
        <input
          id="pay" inputMode="decimal" value={text} placeholder="4500"
          onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
      </div>
      {error ? <span className="field-error" role="alert">{error}</span> : <span className="kpi-note">Click to edit</span>}
    </div>
  );
}

export default function KpiCards({ summary, onSetIncome }) {
  const { spentCents, daysElapsed, daysInMonth, projectedSpendCents, incomeCents } = summary;
  const perDay = daysElapsed > 0 ? Math.round(spentCents / daysElapsed) : null;
  const over = incomeCents > 0 && projectedSpendCents > incomeCents;

  return (
    <section className="kpis" aria-label="Key numbers">
      <PayCard summary={summary} onSetIncome={onSetIncome} />
      <div className="kpi">
        <span className="kpi-icon tone-orange"><Icon name="receipt" size={18} /></span>
        <span className="kpi-label">Spent so far</span>
        <span className="kpi-value">{formatWhole(spentCents)}</span>
        <Sparkline daily={summary.daily} />
      </div>
      <div className="kpi">
        <span className="kpi-icon tone-green"><Icon name="calendar" size={18} /></span>
        <span className="kpi-label">Daily average</span>
        <span className="kpi-value">{perDay === null ? "-" : formatWhole(perDay)}</span>
        <span className="kpi-note">{daysElapsed > 0 ? `Across ${daysElapsed} of ${daysInMonth} days` : "Starts with your first day"}</span>
      </div>
      <div className="kpi">
        <span className="kpi-icon tone-violet"><Icon name="trend" size={18} /></span>
        <span className="kpi-label">Projected month-end</span>
        <span className="kpi-value">{daysElapsed > 0 ? formatWhole(projectedSpendCents) : "-"}</span>
        <span className={`kpi-note${over ? " warn" : ""}`}>
          {daysElapsed === 0 ? "Needs at least one day" : incomeCents <= 0 ? "Add your pay to compare" :
            over ? `${formatWhole(projectedSpendCents - incomeCents)} over your pay` : `${formatWhole(incomeCents - projectedSpendCents)} under your pay`}
        </span>
      </div>
    </section>
  );
}
