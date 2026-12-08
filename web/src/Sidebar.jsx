import { Icon, Logo } from "./icons.jsx";
import { clamp } from "./money.js";

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "grid" },
  { id: "expenses", label: "Expenses", icon: "receipt" },
  { id: "plan", label: "Savings plan", icon: "target" },
];

export default function Sidebar({ view, summary }) {
  const progress = summary ? clamp(summary.daysElapsed / summary.daysInMonth, 0, 1) : 0;
  return (
    <aside className="sidebar">
      <a className="brand" href="#/dashboard" aria-label="Spendwise home">
        <Logo />
        <span>Spendwise</span>
      </a>
      <nav aria-label="Main">
        <ul className="nav">
          {NAV.map((item) => (
            <li key={item.id}>
              <a href={`#/${item.id}`} className="nav-link" aria-current={view === item.id ? "page" : undefined}>
                <Icon name={item.icon} />
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {summary && (
        <div className="side-card">
          <span className="side-label">Month progress</span>
          <strong>
            {summary.daysElapsed === 0
              ? "Not started"
              : summary.daysElapsed >= summary.daysInMonth
                ? "Month complete"
                : `Day ${summary.daysElapsed} of ${summary.daysInMonth}`}
          </strong>
          <div className="meter" role="img" aria-label={`${Math.round(progress * 100)}% of the month has passed`}>
            <span style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      )}
    </aside>
  );
}
