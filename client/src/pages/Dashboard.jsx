import { Building2, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { api } from '../api/index.js';
import LoadError from '../components/LoadError.jsx';
import Message from '../components/Message.jsx';
import { CardSkeletons, PropertyCard } from '../components/Property.jsx';
import { usePageTitle } from '../components/usePageTitle.js';
import { useRequest } from '../components/useRequest.js';
import { useAuth } from '../context/AuthContext.jsx';

function Overview({ data }) {
  const counts = [
    ['Total properties', data.totalProperties, '/properties'],
    ['Property owners', data.totalOwners, '/owners'],
    ['Available', data.byStatus.Available, '/properties?status=Available'],
    ['Occupied', data.byStatus.Occupied, '/properties?status=Occupied'],
  ];
  const most = Math.max(...data.byLocation.map((l) => l.count));
  return (
    <div className="overview">
      <section className="counts" aria-label="Totals">
        {counts.map(([label, value, to]) => <Link key={label} to={to}><strong>{value}</strong>{label}</Link>)}
      </section>
      <section>
        <h2>Properties by location</h2>
        <div className="bars">
          {data.byLocation.map(({ city, count }) => (
            <Link key={city} to={`/properties?${new URLSearchParams({ city })}`}>
              <span>{city}</span>
              <span><i style={{ width: `${(count / most) * 100}%` }} /></span>
              <b>{count}</b>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function Dashboard() {
  usePageTitle('Dashboard');
  const { isAdmin } = useAuth();
  const { data, error, reload } = useRequest(() => api.dashboard());
  const addButton = isAdmin && <Link className="btn" to="/properties/new"><Plus className="icon" />Add property</Link>;

  let body;
  if (error) body = <LoadError title="The dashboard didn’t load" onRetry={reload} />;
  else if (!data) body = <><p className="sr-only" role="status">Loading</p><CardSkeletons /></>;
  else if (!data.totalProperties) {
    body = (
      <Message icon={Building2} title="No properties yet" action={addButton}>
        Properties will appear here once an admin adds them.
      </Message>
    );
  } else {
    body = (
      <>
        <Overview data={data} />
        <section>
          <div className="section-head">
            <h2>Recently added</h2>
            <Link to="/properties">View all properties</Link>
          </div>
          <div className="grid">{data.recent.map((p) => <PropertyCard key={p.propertyId} property={p} />)}</div>
        </section>
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        {addButton}
      </div>
      <div className="stack">{body}</div>
    </>
  );
}
