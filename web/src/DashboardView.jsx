import { useMemo } from "react";
import CutsPanel from "./CutsPanel.jsx";
import DonutChart from "./DonutChart.jsx";
import ExpenseTable from "./ExpenseTable.jsx";
import Hero from "./Hero.jsx";
import KpiCards from "./KpiCards.jsx";
import TrendChart from "./TrendChart.jsx";
import { formatWhole } from "./money.js";

export default function DashboardView({ b }) {
  const { summary, scenario, expenses, categories } = b;
  const limit = summary && scenario && summary.incomeCents > 0 ? summary.incomeCents - scenario.targetSavingsCents : null;
  const recent = useMemo(() => expenses.slice(0, 6), [expenses]);
  if (!summary) return <p className="muted">Loading...</p>;

  return (
    <div className="stack">
      <Hero summary={summary} scenario={scenario} targets={b.targets} selected={b.selected} onSelect={b.setSelected} />
      <KpiCards summary={summary} onSetIncome={b.setIncome} />
      <div className="grid-2">
        <section className="card" aria-labelledby="trend-title">
          <div className="card-head">
            <div>
              <h2 id="trend-title">Spending through the month</h2>
              <p className="muted">{limit !== null ? `Stay under ${formatWhole(limit)} to keep ${b.selected}%.` : "Add your pay to see a spending limit."}</p>
            </div>
          </div>
          <TrendChart summary={summary} limitCents={limit} pct={b.selected} />
        </section>
        <section className="card" aria-labelledby="cat-title">
          <div className="card-head"><h2 id="cat-title">Where it goes</h2></div>
          <DonutChart summary={summary} />
        </section>
      </div>
      <section className="card" aria-labelledby="recent-title">
        <div className="card-head">
          <h2 id="recent-title">Recent expenses</h2>
          <a href="#/expenses" className="link">View all</a>
        </div>
        <ExpenseTable expenses={recent} categories={categories} onDelete={b.deleteExpense} compact />
      </section>
      {scenario && !scenario.alreadyMet && (
        <p className="muted">Want the full cut-by-cut plan? <a href="#/plan" className="link">Open the savings plan</a>.</p>
      )}
    </div>
  );
}
