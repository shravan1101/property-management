export default function TableSkeleton({ rows = 6 }) {
  return (
    <div className="panel">
      <p className="sr-only" role="status">Loading</p>
      <div className="table-skeleton" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => <div className="skel" key={i} />)}
      </div>
    </div>
  );
}
