import { Route, Routes, useParams } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import AppShell from '../layouts/AppShell.jsx';
import ComingSoon from '../pages/ComingSoon.jsx';
import Login from '../pages/Login.jsx';
import NotFound from '../pages/NotFound.jsx';
import Properties from '../pages/Properties.jsx';
import PropertyDetail from '../pages/PropertyDetail.jsx';
import { EditProperty, NewProperty } from '../pages/PropertyForm.jsx';
import { GuestOnly, RequireAdmin, RequireAuth } from './guards.jsx';

function Unknown() {
  const { user } = useAuth();
  if (user === undefined) return null;
  return user ? <AppShell><NotFound /></AppShell> : <NotFound />;
}

// A different property starts with a fresh page.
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
          <Route index element={<ComingSoon title="Dashboard" />} />
          <Route path="properties" element={<Properties />} />
          <Route path="properties/:id" element={<ById page={PropertyDetail} />} />
          <Route path="owners" element={<ComingSoon title="Property Owners" />} />
          <Route path="owners/:id" element={<ComingSoon title="Owner Detail" />} />
          <Route path="settings" element={<ComingSoon title="Settings" />} />
          <Route element={<RequireAdmin />}>
            <Route path="properties/new" element={<NewProperty />} />
            <Route path="properties/:id/edit" element={<ById page={EditProperty} />} />
            <Route path="users" element={<ComingSoon title="Manage Users" />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Unknown />} />
    </Routes>
  );
}
