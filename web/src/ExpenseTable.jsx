import { categoryColor } from "./categories.js";
import { Icon } from "./icons.jsx";
import { dayLabel, formatCents } from "./money.js";

export default function ExpenseTable({ expenses, categories, onDelete, compact = false }) {
  const label = (key) => categories.find((c) => c.key === key)?.label ?? key;
  if (expenses.length === 0) return <p className="muted pad">Nothing here yet.</p>;
  return (
    <div className="table-scroll">
      <table className="expense-table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Category</th>
            {!compact && <th scope="col">Note</th>}
            <th scope="col" className="num">Amount</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((e) => (
            <tr key={e.id}>
              <td>{dayLabel(e.date)}</td>
              <td>
                <span className="cat-chip">
                  <span className="dot" style={{ background: categoryColor(e.category) }} aria-hidden="true" />
                  {label(e.category)}
                </span>
              </td>
              {!compact && <td className="note">{e.note || <span className="muted">-</span>}</td>}
              <td className="num">{formatCents(e.amountCents)}</td>
              <td className="actions">
                <button type="button" className="icon-btn" aria-label={`Delete ${formatCents(e.amountCents)} ${label(e.category)} on ${dayLabel(e.date)}`}
                        onClick={() => onDelete(e.id)}>
                  <Icon name="trash" size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
