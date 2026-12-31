import { Route, Routes, useParams } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import AppShell from '../layouts/AppShell.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import Login from '../pages/Login.jsx';
import NotFound from '../pages/NotFound.jsx';
import OwnerDetail from '../pages/OwnerDetail.jsx';
import Owners from '../pages/Owners.jsx';
import Properties from '../pages/Properties.jsx';
import PropertyDetail from '../pages/PropertyDetail.jsx';
import { EditProperty, NewProperty } from '../pages/PropertyForm.jsx';
import Settings from '../pages/Settings.jsx';
import Users from '../pages/Users.jsx';
import { GuestOnly, RequireAdmin, RequireAuth } from './guards.jsx';

function Unknown() {
  const { user } = useAuth();
  if (user === undefined) return null;
  return user ? <AppShell><NotFound /></AppShell> : <NotFound />;
}

// A different property or owner starts with a fresh page.
function ById({ page: Page }) {
  const { id } = useParams();
  return <Page key={id} id={id} />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<Login />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="properties" element={<Properties />} />
          <Route path="properties/:id" element={<ById page={PropertyDetail} />} />
          <Route path="owners" element={<Owners />} />
          <Route path="owners/:id" element={<ById page={OwnerDetail} />} />
          <Route path="settings" element={<Settings />} />
          <Route element={<RequireAdmin />}>
            <Route path="properties/new" element={<NewProperty />} />
            <Route path="properties/:id/edit" element={<ById page={EditProperty} />} />
            <Route path="users" element={<Users />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Unknown />} />
    </Routes>
  );
}
