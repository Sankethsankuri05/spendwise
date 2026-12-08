import { useMemo, useState } from "react";
import ExpenseTable from "./ExpenseTable.jsx";
import { Icon } from "./icons.jsx";
import { formatCents } from "./money.js";

export default function ExpensesView({ expenses, categories, onDelete }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return expenses.filter((e) => (!category || e.category === category) && (!q || (e.note || "").toLowerCase().includes(q)));
  }, [expenses, query, category]);
  const total = rows.reduce((sum, e) => sum + e.amountCents, 0);

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>All expenses</h2>
          <p className="muted">{rows.length} {rows.length === 1 ? "entry" : "entries"} · {formatCents(total)}</p>
        </div>
        <div className="filters">
          <label className="search">
            <Icon name="search" size={16} />
            <span className="sr-only">Search notes</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes" />
          </label>
          <label>
            <span className="sr-only">Filter by category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
          </label>
        </div>
      </div>
      <ExpenseTable expenses={rows} categories={categories} onDelete={onDelete} />
    </section>
  );
}
