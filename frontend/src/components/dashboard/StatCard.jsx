// D1-D3 (Uwera) - one big number with a label, e.g. "12  Confirmed seats".
// tone: ok | warn | info | danger | neutral (same colours as Mihigo's StatusBadge)
export default function StatCard({ value, label, tone = "neutral", hint }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <strong>{value}</strong>
      <span>{label}</span>
      {hint && <small>{hint}</small>}
    </div>
  );
}