import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import NoAccess from '../pages/NoAccess.jsx';

const Checking = () => <p className="sr-only" role="status">Loading</p>;

// These guards only decide what to show. The server checks every request itself.
export function RequireAuth() {
  const { user, loggedOut } = useAuth();
  const { pathname, search } = useLocation();
  if (user === undefined) return <Checking />;
  if (!user) return <Navigate to="/login" replace state={loggedOut ? null : { from: pathname + search }} />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Outlet /> : <NoAccess />;
}

export function GuestOnly() {
  const { user } = useAuth();
  const { state } = useLocation();
  if (user === undefined) return <Checking />;
  if (user) return <Navigate to={state?.from ?? '/'} replace />;
  return <Outlet />;
}
