import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';

// First, last and the pages either side of the current one; null is a gap.
function pageList(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages);
  return shown.flatMap((n, i) => (i && n - shown[i - 1] > 1 ? [null, n] : [n]));
}

export default function Pagination({ page, pages, total, size, linkTo }) {
  const first = total ? (page - 1) * size + 1 : 0;
  const arrow = (to, label, Icon, off) => (
    <li>
      {off ? <a aria-disabled="true" aria-label={label}><Icon className="icon" /></a> : <Link to={linkTo(to)} aria-label={label}><Icon className="icon" /></Link>}
    </li>
  );
  return (
    <nav className="pages" aria-label="Pages">
      <p className="small muted num">Showing {first} to {Math.min(page * size, total)} of {total}</p>
      {pages > 1 && (
        <ul>
          {arrow(page - 1, 'Previous page', ChevronLeft, page === 1)}
          <li className="page-of">Page {page} of {pages}</li>
          {pageList(page, pages).map((n, i) => (
            <li key={n ?? `gap-${i}`}>
              {n ? <Link to={linkTo(n)} aria-current={n === page ? 'page' : undefined}>{n}</Link> : <span className="gap">…</span>}
            </li>
          ))}
          {arrow(page + 1, 'Next page', ChevronRight, page === pages)}
        </ul>
      )}
    </nav>
  );
}
