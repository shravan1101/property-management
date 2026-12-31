import { Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router';
import Brand from '../components/Brand.jsx';
import { isOutside } from '../components/isOutside.js';
import NavLinks from '../components/NavLinks.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

export default function AppShell({ children }) {
  const { user, isAdmin } = useAuth();
  const { theme, setTheme } = useTheme();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const menu = useRef(null);
  const query = pathname === '/properties' ? (params.get('q') ?? '') : '';
  const closeMenu = () => menu.current?.close();
  const ThemeIcon = theme === 'dark' ? Sun : Moon;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const search = (event) => {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    navigate(q ? `/properties?${new URLSearchParams({ q })}` : '/properties');
  };

  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <div className="app">
        <aside className="sidebar">
          <div className="sidebar-inner">
            <Brand />
            <NavLinks />
          </div>
        </aside>
        <div className="main">
          <header className="topbar">
            <button type="button" className="icon-btn mobile-only" aria-label="Open menu" onClick={() => menu.current.showModal()}>
              <Menu className="icon" />
            </button>
            <span className="app-title mobile-only">Property Manager</span>
            <form className="topbar-search with-icon lead" role="search" onSubmit={search}>
              <Search className="icon" />
              <input key={query} className="input" type="search" name="q" defaultValue={query} placeholder="Search properties" aria-label="Search properties" />
            </form>
            <div className="account">
              <Link className="icon-btn mobile-only" to="/properties" aria-label="Search properties">
                <Search className="icon" />
              </Link>
              <button type="button" className="icon-btn" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                <ThemeIcon className="icon" />
              </button>
              <p className="account-name">
                {user.username}
                <small>{isAdmin ? 'Admin' : 'Regular user'}</small>
              </p>
            </div>
          </header>
          <main className="content" id="content">
            {children ?? <Outlet />}
          </main>
        </div>
      </div>
      {/* Phone menu. Clicking outside the panel closes it. */}
      <dialog ref={menu} className="drawer" aria-label="Menu" onClick={(event) => isOutside(event) && closeMenu()}>
        <div className="dialog-head">
          <Brand onClick={closeMenu} />
          <button type="button" className="icon-btn" aria-label="Close menu" onClick={closeMenu}>
            <X className="icon" />
          </button>
        </div>
        <NavLinks onNavigate={closeMenu} />
      </dialog>
    </>
  );
}
