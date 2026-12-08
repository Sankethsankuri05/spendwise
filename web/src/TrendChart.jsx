import { useEffect, useRef, useState } from "react";
import { compactCents, dayLabel, formatCents, formatWhole } from "./money.js";

const M = { l: 52, r: 14, t: 18, b: 30 };

/** Picks a round tick step (1, 2, 5 x 10^n dollars) so axis labels are clean, and a top that is a multiple of it. */
function scale(maxCents) {
  const dollars = Math.max(maxCents / 100, 4);
  const raw = dollars / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((v) => v >= raw);
  return { top: Math.ceil(dollars / step) * step * 100, step: step * 100 };
}

export default function TrendChart({ summary, limitCents, pct }) {
  const [hover, setHover] = useState(null);
  const [W, setW] = useState(720);
  const frame = useRef(null);
  useEffect(() => {
    const el = frame.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const H = W < 480 ? 240 : 290; // drawn at true size so text stays readable on phones

  const { daily, daysInMonth, daysElapsed, spentCents, projectedSpendCents } = summary;
  const showProjection = daysElapsed > 0 && daysElapsed < daysInMonth;
  const { top, step } = scale(Math.max(limitCents ?? 0, showProjection ? projectedSpendCents : 0, spentCents, 1) * 1.05);
  const x = (day) => M.l + ((day - 1) / (daysInMonth - 1)) * (W - M.l - M.r);
  const y = (cents) => M.t + (1 - cents / top) * (H - M.t - M.b);

  const pts = daily.filter((d) => d.cumulativeCents !== null).map((d, i) => [x(i + 1), y(d.cumulativeCents)]);
  const line = pts.map(([px, py], i) => `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  const area = pts.length > 1 ? `${line} L${pts[pts.length - 1][0].toFixed(1)},${y(0)} L${pts[0][0].toFixed(1)},${y(0)} Z` : "";
  const lastCum = daysElapsed > 0 ? daily[daysElapsed - 1].cumulativeCents : 0;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const xTicks = [1, 8, 15, 22, daysInMonth];

  function onMove(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * W;
    const day = Math.round(1 + ((px - M.l) / (W - M.l - M.r)) * (daysInMonth - 1));
    setHover(Math.min(daysInMonth, Math.max(1, day)));
  }

  const hovered = hover ? daily[hover - 1] : null;
  const description =
    `Line chart of money spent each day of the month, adding up to ${formatCents(spentCents)} so far.` +
    (limitCents !== null ? ` A dashed line marks the ${formatCents(limitCents)} spending limit that keeps ${pct}% of your pay.` : "");

  return (
    <div>
      <div className="trend" ref={frame} onPointerLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={description} className="trend-svg">
          <defs>
            <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: "var(--primary)", stopOpacity: 0.28 }} />
              <stop offset="1" style={{ stopColor: "var(--primary)", stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} className="grid" />
              <text x={M.l - 8} y={y(t) + 4} textAnchor="end" className="axis-text">{compactCents(t)}</text>
            </g>
          ))}
          {xTicks.map((d) => (
            <text key={d} x={x(d)} y={H - 8} textAnchor="middle" className="axis-text">{d}</text>
          ))}
          {area && <path d={area} fill="url(#trend-fill)" />}
          {limitCents !== null && (
            <g>
              <line x1={M.l} x2={W - M.r} y1={y(limitCents)} y2={y(limitCents)} className="limit-line" />
              <text x={M.l + 8} y={y(limitCents) - 6} className="limit-text">
                {`Limit to keep ${pct}%: ${formatWhole(limitCents)}`}
              </text>
            </g>
          )}
          {showProjection && (
            <line x1={x(daysElapsed)} y1={y(lastCum)} x2={x(daysInMonth)} y2={y(projectedSpendCents)} className="pace-line" />
          )}
          {line && <path d={line} className="spend-line" fill="none" />}
          {daysElapsed > 0 && <circle cx={x(daysElapsed)} cy={y(lastCum)} r="5" className="spend-dot" />}
          {hovered && hovered.cumulativeCents !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={M.t} y2={H - M.b} className="crosshair" />
              <circle cx={x(hover)} cy={y(hovered.cumulativeCents)} r="5" className="spend-dot" />
            </g>
          )}
          <rect x={M.l} y={M.t} width={W - M.l - M.r} height={H - M.t - M.b} fill="transparent" onPointerMove={onMove} />
        </svg>
        {hovered && (
          <div className="tip" style={{ left: `${(x(hover) / W) * 100}%` }} role="status">
            <strong>{dayLabel(hovered.date)}</strong>
            {hovered.cumulativeCents !== null ? (
              <>
                <span>Spent so far: {formatCents(hovered.cumulativeCents)}</span>
                <span>That day: {formatCents(hovered.spentCents)}</span>
              </>
            ) : (
              <span>Hasn't happened yet</span>
            )}
          </div>
        )}
      </div>

      <ul className="legend" aria-label="Legend">
        <li><span className="line-swatch solid" aria-hidden="true" />Spent so far</li>
        {showProjection && <li><span className="line-swatch dotted" aria-hidden="true" />At today's pace</li>}
        {limitCents !== null && <li><span className="line-swatch dashed" aria-hidden="true" />Spending limit</li>}
      </ul>

      <details className="table-view">
        <summary>View as a table</summary>
        <table>
          <thead>
            <tr><th scope="col">Day</th><th scope="col">Spent that day</th><th scope="col">Spent so far</th></tr>
          </thead>
          <tbody>
            {daily.filter((d) => d.spentCents > 0).map((d) => (
              <tr key={d.date}>
                <th scope="row">{dayLabel(d.date)}</th>
                <td>{formatCents(d.spentCents)}</td>
                <td>{formatCents(d.cumulativeCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {spentCents === 0 && <p className="muted">No spending logged yet.</p>}
      </details>
    </div>
  );
}
