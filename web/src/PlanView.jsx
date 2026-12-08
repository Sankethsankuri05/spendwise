import CutsPanel from "./CutsPanel.jsx";
import SavingsOptions from "./SavingsOptions.jsx";

export default function PlanView({ b }) {
  if (!b.summary) return <p className="muted">Loading...</p>;
  if (b.planError) return <p className="banner" role="alert">{b.planError}</p>;
  return (
    <div className="stack">
      <SavingsOptions plan={b.plan} targets={b.targets} selected={b.selected} onSelect={b.setSelected}
                      custom={b.custom} onCustom={b.setCustom} customPct={b.customPct} />
      <CutsPanel scenario={b.scenario} summary={b.summary} advice={b.advice} adviceBusy={b.adviceBusy}
                 adviceError={b.adviceError} onAdvice={b.getAdvice} />
    </div>
  );
}
