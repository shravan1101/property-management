import { ChevronLeft, Building2, Pencil, Phone, Plus, Trash2, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api/index.js';
import DeleteOwnerDialog from '../components/DeleteOwnerDialog.jsx';
import LoadError from '../components/LoadError.jsx';
import Message from '../components/Message.jsx';
import OwnerFormDialog from '../components/OwnerFormDialog.jsx';
import { CardSkeletons, PropertyCard } from '../components/Property.jsx';
import { usePageTitle } from '../components/usePageTitle.js';
import { useRequest } from '../components/useRequest.js';
import { useAuth } from '../context/AuthContext.jsx';

const LIMIT = 24;

function Properties({ owner, isAdmin }) {
  const list = useRequest(() => api.properties({ owner: owner.id, limit: LIMIT }), owner.id);
  if (list.error) return <LoadError title="Their properties didn’t load" onRetry={list.reload} />;
  if (!list.data) return <CardSkeletons count={3} />;
  const { items, total } = list.data;
  if (!total) {
    return (
      <Message icon={Building2} title="No properties linked yet" action={isAdmin && <Link className="btn" to="/properties/new"><Plus className="icon" />Add property</Link>}>
        {owner.ownerName} will show here as the owner once a property is linked.
      </Message>
    );
  }
  return (
    <section>
      <div className="section-head">
        <h2>{total} {total === 1 ? 'property' : 'properties'}</h2>
        {total > items.length && <Link to={`/properties?owner=${owner.id}`}>View all {total}</Link>}
      </div>
      <div className="grid">{items.map((p) => <PropertyCard key={p.propertyId} property={p} />)}</div>
    </section>
  );
}

export default function OwnerDetail({ id }) {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const request = useRequest(() => api.owner(id), id);
  const owner = request.data;
  const [dialog, setDialog] = useState(null); // 'edit' or 'delete'
  usePageTitle(owner?.ownerName ?? 'Owner');

  const back = <Link className="back" to="/owners"><ChevronLeft className="icon" />Property Owners</Link>;
  if (request.error?.status === 404) {
    return (
      <>
        {back}
        <Message icon={User} level="h1" title="Owner not found" action={<Link className="btn" to="/owners">View all owners</Link>}>
          This owner doesn&apos;t exist, or has been deleted.
        </Message>
      </>
    );
  }
  if (request.error) return <>{back}<LoadError level="h1" title="This owner didn’t load" onRetry={request.reload} /></>;
  if (!owner) return <>{back}<p className="muted" role="status">Loading</p></>;

  return (
    <>
      {back}
      <div className="page-head">
        <h1>{owner.ownerName}</h1>
        {isAdmin && (
          <div className="actions">
            <button type="button" className="btn secondary" onClick={() => setDialog('edit')}><Pencil className="icon" />Edit</button>
            <button type="button" className="btn secondary" onClick={() => setDialog('delete')}><Trash2 className="icon" />Delete</button>
          </div>
        )}
      </div>

      <dl className="contact-grid">
        <div>
          <dt>Phone</dt>
          <dd><a className="contact" href={`tel:${owner.phone.replace(/\s/g, '')}`}><Phone className="icon" />{owner.phone}</a></dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{owner.email ? <a href={`mailto:${owner.email}`}>{owner.email}</a> : <span className="muted">No email</span>}</dd>
        </div>
        <div><dt>Address</dt><dd>{owner.address || <span className="muted">No address</span>}</dd></div>
        <div><dt>Notes</dt><dd>{owner.notes || <span className="muted">No notes</span>}</dd></div>
      </dl>

      <Properties owner={owner} isAdmin={isAdmin} />

      <OwnerFormDialog open={dialog === 'edit'} owner={owner} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); request.reload(); }} />
      <DeleteOwnerDialog open={dialog === 'delete'} owner={owner} onClose={() => setDialog(null)} onDeleted={() => navigate('/owners', { replace: true })} />
    </>
  );
}
