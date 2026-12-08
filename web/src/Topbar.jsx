import { Icon } from "./icons.jsx";
import { monthLabel, shiftMonth } from "./money.js";

export default function Topbar({ title, month, onMonth, isDark, onToggleTheme, onAdd }) {
  return (
    <header className="topbar">
      <h1>{title}</h1>
      <div className="topbar-tools">
        <div className="month-nav" role="group" aria-label="Month">
          <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => onMonth(shiftMonth(month, -1))}>
            <Icon name="left" size={18} />
          </button>
          <span className="month-name" aria-live="polite">{monthLabel(month)}</span>
          <button type="button" className="icon-btn" aria-label="Next month" onClick={() => onMonth(shiftMonth(month, 1))}>
            <Icon name="right" size={18} />
          </button>
        </div>
        <button type="button" className="icon-btn" onClick={onToggleTheme} aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}>
          <Icon name={isDark ? "sun" : "moon"} size={18} />
        </button>
        <button type="button" className="cta" onClick={onAdd}>
          <Icon name="plus" size={18} />
          Add expense
        </button>
      </div>
    </header>
  );
}
