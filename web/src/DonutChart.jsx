import { useState } from "react";
import { categoryColor } from "./categories.js";
import { formatCents, formatWhole } from "./money.js";

const R = 64;
const C = 2 * Math.PI * R;
const GAP = 2.5;

export default function DonutChart({ summary }) {
  const [active, setActive] = useState(null);
  const rows = summary.byCategory;
  if (rows.length === 0) {
    return <p className="muted">No spending logged for this month yet. Use "Add expense" to start.</p>;
  }
  const total = summary.spentCents;
  const shown = rows.find((r) => r.key === active);

  let offset = 0;
  const slices = rows.map((row) => {
    const length = (row.spentCents / total) * C;
    const slice = { row, length: Math.max(length - (rows.length > 1 ? GAP : 0), 0.5), offset };
    offset += length;
    return slice;
  });

  return (
    <div className="donut-wrap">
      <div className="donut">
        <svg viewBox="0 0 160 160" role="img" aria-label={`Spending by category, ${formatCents(total)} in total. Biggest: ${rows[0].label}, ${rows[0].sharePct}%.`}>
          {slices.map(({ row, length, offset: off }) => (
            <circle
              key={row.key} cx="80" cy="80" r={R} fill="none" strokeWidth={active === row.key ? 24 : 20}
              stroke={categoryColor(row.key)} strokeDasharray={`${length} ${C - length}`} strokeDashoffset={-off}
              transform="rotate(-90 80 80)" opacity={active && active !== row.key ? 0.35 : 1}
              onPointerEnter={() => setActive(row.key)} onPointerLeave={() => setActive(null)}
            />
          ))}
        </svg>
        <div className="donut-text">
          <span>{shown ? shown.label : "Spent"}</span>
          <strong>{formatWhole(shown ? shown.spentCents : total)}</strong>
          {shown && <span>{shown.sharePct}%</span>}
        </div>
      </div>

      <ul className="cat-list">
        {rows.map((row) => (
          <li
            key={row.key} className={`cat-row${active === row.key ? " on" : ""}`}
            onPointerEnter={() => setActive(row.key)} onPointerLeave={() => setActive(null)}
          >
            <span className="dot" style={{ background: categoryColor(row.key) }} aria-hidden="true" />
            <span className="cat-name">
              {row.label}
              {row.essential && <span className="tag">Essential</span>}
            </span>
            <span className="cat-amount">{formatCents(row.spentCents)}</span>
            <span className="cat-pct">{row.sharePct}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
