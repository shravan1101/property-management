import { usePageTitle } from '../components/usePageTitle.js';

// Stands in for pages that are built in later steps.
export default function ComingSoon({ title }) {
  usePageTitle(title);
  return (
    <>
      <div className="page-head"><h1>{title}</h1></div>
      <p className="muted">This page isn’t built yet.</p>
    </>
  );
}
