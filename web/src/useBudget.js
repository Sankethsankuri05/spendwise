import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api.js";
import { currentMonth } from "./money.js";

const DEFAULT_TARGETS = [10, 15, 20];

/** All data and actions for the dashboard, so views stay presentational. */
export function useBudget() {
  const [month, setMonth] = useState(currentMonth());
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [plan, setPlan] = useState(null);
  const [planError, setPlanError] = useState("");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(15);
  const [custom, setCustom] = useState("");
  const [advice, setAdvice] = useState(null);
  const [adviceBusy, setAdviceBusy] = useState(false);
  const [adviceError, setAdviceError] = useState("");
  const latest = useRef(0);

  const customPct = /^\d{1,2}$/.test(custom) && Number(custom) >= 1 && Number(custom) <= 60 ? Number(custom) : null;
  const targets = useMemo(() => {
    const list = [...DEFAULT_TARGETS];
    if (customPct && !list.includes(customPct)) list.push(customPct);
    return list.sort((a, b) => a - b);
  }, [customPct]);
  const targetsKey = targets.join(",");
  const activePct = targets.includes(selected) ? selected : 15;
  const scenario = plan?.scenarios.find((s) => s.savePct === activePct) ?? null;

  useEffect(() => {
    api.categories().then(setCategories).catch((e) => setError(e.message));
  }, []);

  const refresh = useCallback(async () => {
    const id = ++latest.current;
    try {
      const [s, e] = await Promise.all([api.summary(month), api.expenses(month)]);
      if (id !== latest.current) return;
      setSummary(s);
      setExpenses(e);
      setError("");
    } catch (err) {
      if (id === latest.current) setError(err.message);
      return;
    }
    try {
      const p = await api.plan(month, targetsKey);
      if (id !== latest.current) return;
      setPlan(p);
      setPlanError("");
    } catch (err) {
      if (id === latest.current) {
        setPlan(null);
        setPlanError(err.message);
      }
    }
    if (id === latest.current) {
      setAdvice(null); // the numbers changed, so earlier advice is out of date
      setAdviceError("");
    }
  }, [month, targetsKey]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const run = useCallback(
    async (action) => {
      try {
        await action();
        await refresh();
      } catch (e) {
        setError(e.message);
      }
    },
    [refresh],
  );

  const getAdvice = useCallback(async () => {
    setAdviceBusy(true);
    setAdviceError("");
    try {
      const result = await api.plan(month, targetsKey, true);
      if (result.adviceSource === "none") {
        setAdviceError("The advisor service isn't running. Start it (see the README) to get tips.");
      } else {
        setAdvice(result);
      }
    } catch (e) {
      setAdviceError(e.message);
    } finally {
      setAdviceBusy(false);
    }
  }, [month, targetsKey]);

  return {
    month, setMonth, categories, summary, expenses, plan, planError, error,
    targets, selected: activePct, setSelected, custom, setCustom, customPct, scenario,
    advice, adviceBusy, adviceError, getAdvice,
    setIncome: (cents) => run(() => api.setIncome(month, cents)),
    // addExpense throws on failure so the dialog can show the message next to the form
    addExpense: async (body) => {
      await api.addExpense(body);
      await refresh();
    },
    deleteExpense: (id) => run(() => api.deleteExpense(id)),
  };
}
