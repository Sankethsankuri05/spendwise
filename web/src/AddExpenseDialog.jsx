import { useActionState, useEffect, useRef } from "react";
import { monthLabel, todayIso, toCents } from "./money.js";

/** Native <dialog> + React 19 useActionState: the form posts through an action and keeps what was typed on error. */
export default function AddExpenseDialog({ open, onClose, categories, month, onAdd }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const inMonth = (d) => d.startsWith(month);
  const defaultDate = inMonth(todayIso()) ? todayIso() : `${month}-01`;

  const [state, action, pending] = useActionState(async (_prev, form) => {
    const values = {
      date: String(form.get("date") || ""),
      category: String(form.get("category") || ""),
      amount: String(form.get("amount") || ""),
      note: String(form.get("note") || ""),
    };
    const cents = toCents(values.amount);
    if (!values.date) return { error: "Pick a date.", values };
    if (cents === null || cents <= 0) return { error: "Enter an amount greater than zero, like 12.50.", values };
    try {
      await onAdd({ date: values.date, category: values.category, amountCents: cents, note: values.note.trim() });
    } catch (e) {
      return { error: e.message, values };
    }
    onClose();
    return { error: "", values: null, done: Date.now() };
  }, { error: "", values: null });

  const v = state.values;

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} aria-labelledby="add-title"
            onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form action={action} className="dialog-body" key={state.done ?? "form"}>
        <h2 id="add-title">Add expense</h2>
        <p className="muted">Logging into {monthLabel(month)}.</p>

        <label>
          Amount
          <input name="amount" inputMode="decimal" placeholder="12.50" autoFocus defaultValue={v?.amount ?? ""} required />
        </label>
        <label>
          Category
          <select name="category" defaultValue={v?.category ?? "GROCERIES"}>
            {categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </label>
        <label>
          Date
          <input type="date" name="date" min={`${month}-01`} max={`${month}-31`} defaultValue={v?.date ?? defaultDate} required />
        </label>
        <label>
          Note (optional)
          <input name="note" maxLength={80} placeholder="Lunch with team" defaultValue={v?.note ?? ""} />
        </label>

        {state.error && <p className="form-error" role="alert">{state.error}</p>}

        <div className="dialog-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="cta" disabled={pending}>{pending ? "Saving..." : "Save expense"}</button>
        </div>
      </form>
    </dialog>
  );
}
