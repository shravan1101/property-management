import { Building2 } from 'lucide-react';
import { Link } from 'react-router';

export default function Brand({ to = '/', onClick }) {
  return (
    <Link className="brand" to={to} onClick={onClick}>
      <span className="brand-mark"><Building2 className="icon" /></span>
      <span className="text">Property Manager</span>
    </Link>
  );
}
