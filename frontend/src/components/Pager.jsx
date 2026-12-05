import "./Pager.css";

// F1 (Uwera) - "Previous · Page 2 of 5 · Next" under a long list.
// result: { page, totalPages, total } from the API;  onPage(newPage) loads that page.
export default function Pager({ result, onPage, label = "Pages" }) {
  if (!result || result.totalPages <= 1) return null;
  const { page, totalPages, total } = result;
  return (
    <nav className="pager" aria-label={label}>
      <button type="button" className="secondary" onClick={() => onPage(page - 1)} disabled={page <= 1}>
        ‹ Previous
      </button>
      <span aria-live="polite">
        Page <strong>{page}</strong> of <strong>{totalPages}</strong> <span className="muted">({total} in total)</span>
      </span>
      <button type="button" className="secondary" onClick={() => onPage(page + 1)} disabled={page >= totalPages}>
        Next ›
      </button>
    </nav>
  );
}