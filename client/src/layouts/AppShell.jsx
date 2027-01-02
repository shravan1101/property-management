import { ArrowUpRight, Menu, Moon, Plus, Search, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import Brand from '../components/Brand.jsx';
import { isOutside } from '../components/isOutside.js';
import Lines from '../components/Lines.jsx';
import NavLinks from '../components/NavLinks.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

// Takes the place of the Add Property menu link when the menu has room for it.
function AddBox({ current }) {
  return (
    <div className="nav-box">
      <Plus className="icon" />
      <p>Got a new property?</p>
      <Link className="btn" to="/properties/new" aria-current={current ? 'page' : undefined}>Add property<ArrowUpRight className="icon" /></Link>
    </div>
  );
}

// Dashboard only. Opens All Properties, which has its own search box.
function TopSearch() {
  const navigate = useNavigate();
  const search = (event) => {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    navigate(q ? `/properties?${new URLSearchParams({ q })}` : '/properties');
  };
  return (
    <form className="topbar-search with-icon lead" role="search" onSubmit={search}>
      <Search className="icon" />
      <input className="input" type="search" name="q" placeholder="Search properties" aria-label="Search properties" />
    </form>
  );
}

export default function AppShell({ children }) {
  const { user, isAdmin } = useAuth();
  const { theme, other, setTheme } = useTheme();
  const { pathname } = useLocation();
  const onDashboard = pathname === '/';
  const menu = useRef(null);
  // The dashboard's welcome panel reaches the top bar, so the lines can run behind it.
  const [panel, setPanel] = useState(false);
  const closeMenu = () => menu.current?.close();
  const ThemeIcon = theme === 'dark' ? Sun : Moon;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <div className="app">
        <aside className="sidebar">
          <div className="sidebar-inner">
            <Brand />
            <NavLinks />
            <Lines kind="side" shore="top" />
            {isAdmin && <AddBox current={pathname === '/properties/new'} />}
          </div>
        </aside>
        <div className="main">
          <Lines kind="top" shore={panel ? undefined : 'bottom'} />
          <header className="topbar">
            <button type="button" className="icon-btn mobile-only" aria-label="Open menu" onClick={() => menu.current.showModal()}>
              <Menu className="icon" />
            </button>
            <span className="app-title mobile-only">Property Manager</span>
            {onDashboard && <TopSearch />}
            <div className="account">
              {onDashboard && (
                <Link className="icon-btn mobile-only" to="/properties" aria-label="Search properties">
                  <Search className="icon" />
                </Link>
              )}
              <button type="button" className="icon-btn" aria-label={`Switch to ${other} mode`} onClick={() => setTheme(other)}>
                <ThemeIcon className="icon" />
              </button>
              <p className="account-name">
                {user.username}
                <small>{isAdmin ? 'Admin' : 'Regular user'}</small>
              </p>
            </div>
          </header>
          <main className="content" id="content">
            {children ?? <Outlet context={setPanel} />}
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
