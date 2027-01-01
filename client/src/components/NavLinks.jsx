import { Building2, House, LogOut, Plus, SlidersHorizontal, User, Users } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

const ITEMS = [
  { label: 'Dashboard', to: '/', icon: House },
  { label: 'All Properties', to: '/properties', icon: Building2 },
  { label: 'Property Owners', to: '/owners', icon: User },
  { label: 'Add Property', to: '/properties/new', icon: Plus, admin: true, className: 'nav-add' },
  { label: 'Manage Users', to: '/users', icon: Users, admin: true },
  { label: 'Settings', to: '/settings', icon: SlidersHorizontal },
];

// The menu item for a path. A property's page belongs under All Properties.
function activeItem(path) {
  if (path === '/properties/new') return '/properties/new';
  if (path === '/') return '/';
  return `/${path.split('/')[1]}`;
}

export default function NavLinks({ onNavigate }) {
  const { isAdmin, logout } = useAuth();
  const active = activeItem(useLocation().pathname);
  const navigate = useNavigate();

  const leave = async (event) => {
    event.preventDefault();
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <nav className="nav" aria-label="Main">
        {ITEMS.filter((item) => isAdmin || !item.admin).map(({ label, to, icon: Icon, className }) => (
          <Link key={to} className={className} to={to} title={label} aria-current={active === to ? 'page' : undefined} onClick={onNavigate}>
            <Icon className="icon" />
            <span className="text">{label}</span>
          </Link>
        ))}
      </nav>
      <nav className="nav" aria-label="Account">
        <a href="/login" title="Logout" onClick={leave}>
          <LogOut className="icon" />
          <span className="text">Logout</span>
        </a>
      </nav>
    </>
  );
}
