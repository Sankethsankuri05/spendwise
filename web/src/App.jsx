import { useEffect, useState } from "react";
import AddExpenseDialog from "./AddExpenseDialog.jsx";
import DashboardView from "./DashboardView.jsx";
import ExpensesView from "./ExpensesView.jsx";
import PlanView from "./PlanView.jsx";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";
import { useBudget } from "./useBudget.js";

const VIEWS = { dashboard: "Dashboard", expenses: "Expenses", plan: "Savings plan" };

function useHashView() {
  const read = () => {
    const id = window.location.hash.replace(/^#\//, "");
    return id in VIEWS ? id : "dashboard";
  };
  const [view, setView] = useState(read);
  useEffect(() => {
    const onChange = () => setView(read());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return view;
}

function useTheme() {
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved) return saved === "dark";
    } catch { /* storage unavailable */ }
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch { /* ignore */ }
  }, [dark]);
  return [dark, () => setDark((d) => !d)];
}

export default function App() {
  const b = useBudget();
  const view = useHashView();
  const [dark, toggleTheme] = useTheme();
  const [adding, setAdding] = useState(false);

  return (
    <div className="shell">
      {/* React 19 hoists <title> into <head> */}
      <title>{`${VIEWS[view]} · Spendwise`}</title>
      <Sidebar view={view} summary={b.summary} />
      <div className="main">
        <Topbar title={VIEWS[view]} month={b.month} onMonth={b.setMonth} isDark={dark} onToggleTheme={toggleTheme} onAdd={() => setAdding(true)} />
        <main className="content">
          {b.error && <p className="banner" role="alert">{b.error}</p>}
          {view === "dashboard" && <DashboardView b={b} />}
          {view === "expenses" && <ExpensesView expenses={b.expenses} categories={b.categories} onDelete={b.deleteExpense} />}
          {view === "plan" && <PlanView b={b} />}
        </main>
      </div>
      <AddExpenseDialog open={adding} onClose={() => setAdding(false)} categories={b.categories} month={b.month} onAdd={b.addExpense} />
    </div>
  );
}
