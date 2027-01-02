import { ArrowUpRight, Building2, Plus } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useOutletContext } from 'react-router';
import { api } from '../api/index.js';
import Art from '../components/Art.jsx';
import LoadError from '../components/LoadError.jsx';
import Message from '../components/Message.jsx';
import { placeOf, Price, StatusBadge, statusClass } from '../components/Property.jsx';
import { usePageTitle } from '../components/usePageTitle.js';
import { useRequest } from '../components/useRequest.js';
import { useAuth } from '../context/AuthContext.jsx';

const RECENT = 6; // as many as the server sends
const number = (n) => n.toLocaleString('en-GB');
const listOf = (filter) => `/properties?${new URLSearchParams(filter)}`;

function Welcome({ children, cards }) {
  const { user } = useAuth();
  const setPanel = useOutletContext();
  useEffect(() => {
    setPanel(true);
    return () => setPanel(false);
  }, [setPanel]);
  return (
    <section className="welcome">
      <div className="welcome-text">
        <p>Hello, {user.username}</p>
        {children}
      </div>
      <div className="welcome-cards">{cards}</div>
    </section>
  );
}

function Summary({ data }) {
  const { isAdmin } = useAuth();
  const { totalProperties: total } = data;
  const cards = [
    ['Available', data.byStatus.Available, listOf({ status: 'Available' }), 'house'],
    ['Occupied', data.byStatus.Occupied, listOf({ status: 'Occupied' }), 'skyline'],
    ['Property owners', data.totalOwners, '/owners', 'globe'],
  ];
  return (
    <Welcome
      cards={cards.map(([label, value, to, art]) => (
        <Link key={label} to={to}><span className="label-text">{label}</span><strong>{number(value)}</strong><Art name={art} /></Link>
      ))}
    >
      <h1>You have {number(total)} {total === 1 ? 'property' : 'properties'} on record</h1>
      <div className="actions">
        <Link className="btn" to="/properties">View all properties<ArrowUpRight className="icon" /></Link>
        {isAdmin && <Link className="btn secondary nav-add" to="/properties/new"><Plus className="icon" />Add property</Link>}
      </div>
    </Welcome>
  );
}

function ByLocation({ places }) {
  const most = Math.max(...places.map((p) => p.count));
  return (
    <section>
      <h2>Properties by location</h2>
      <div className="bars">
        {places.map(({ city, count }) => (
          <Link key={city} to={listOf({ city })}>
            <span title={city}>{city}</span>
            <span><i style={{ width: `${(count / most) * 100}%` }} /></span>
            <b>{number(count)}</b>
          </Link>
        ))}
      </div>
    </section>
  );
}

function ByStatus({ counts }) {
  const statuses = Object.keys(counts); // the usual four, then custom ones in use
  // Custom statuses share one grey part of the bar.
  const parts = {};
  for (const status of statuses) parts[statusClass(status)] = (parts[statusClass(status)] ?? 0) + counts[status];
  return (
    <section>
      <h2>Properties by status</h2>
      <div className="split" aria-hidden="true">
        {Object.entries(parts).filter(([, count]) => count).map(([name, count]) => <i key={name} className={name} style={{ flex: count }} />)}
      </div>
      <div className="split-key">
        {statuses.map((status) => (
          <Link key={status} to={listOf({ status })}><StatusBadge status={status}> <b>{number(counts[status])}</b></StatusBadge></Link>
        ))}
      </div>
    </section>
  );
}

function Recent({ properties }) {
  return (
    <section>
      <div className="section-head">
        <h2>Recently added</h2>
        <Link to="/properties">See all</Link>
      </div>
      <ul className="recent">
        {properties.slice(0, RECENT).map((p) => (
          <li key={p.propertyId}>
            <h3><Link to={`/properties/${p.propertyId}`}>{p.propertyName}</Link></h3>
            <p className="small muted">{placeOf(p)}</p>
            <Price price={p.price} />
            <div className="card-foot">
              <span className="small num">{p.propertyId}</span>
              <StatusBadge status={p.status} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Loading() {
  const blocks = (count, height) => Array.from({ length: count }, (_, i) => <div key={i} className="skel" style={{ height }} />);
  return (
    <div className="stack">
      <h1 className="sr-only">Dashboard</h1>
      <p className="sr-only" role="status">Loading</p>
      <Welcome cards={blocks(3, 260)}>
        <div className="skel" style={{ width: '80%', height: 40 }} />
        <div className="skel" style={{ width: '55%', height: 40 }} />
      </Welcome>
      <div className="dash" aria-hidden="true">
        <div><section><h2>Properties by location</h2><div className="bars is-loading">{blocks(5, 20)}</div></section></div>
        <section><div className="section-head"><h2>Recently added</h2></div><div className="recent">{blocks(RECENT, 100)}</div></section>
      </div>
    </div>
  );
}

export default function Dashboard() {
  usePageTitle('Dashboard');
  const { isAdmin } = useAuth();
  const { data, error, reload } = useRequest(() => api.dashboard());

  if (!data && !error) return <Loading />;
  if (error || !data.totalProperties) {
    return (
      <>
        <div className="page-head"><h1>Dashboard</h1></div>
        {error ? <LoadError title="The dashboard didn’t load" onRetry={reload} /> : (
          <Message icon={Building2} title="No properties yet" action={isAdmin && <Link className="btn" to="/properties/new"><Plus className="icon" />Add property</Link>}>
            Properties will appear here once an admin adds them.
          </Message>
        )}
      </>
    );
  }
  return (
    <div className="stack">
      <Summary data={data} />
      <div className="dash">
        <div>
          <ByLocation places={data.byLocation} />
          <ByStatus counts={data.byStatus} />
        </div>
        <Recent properties={data.recent} />
      </div>
    </div>
  );
}
