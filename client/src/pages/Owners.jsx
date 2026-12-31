import { Pencil, Phone, Plus, Trash2, User } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { api } from '../api/index.js';
import DeleteOwnerDialog from '../components/DeleteOwnerDialog.jsx';
import LoadError from '../components/LoadError.jsx';
import Message from '../components/Message.jsx';
import OwnerFormDialog from '../components/OwnerFormDialog.jsx';
import Pagination from '../components/Pagination.jsx';
import SearchBox from '../components/SearchBox.jsx';
import TableSkeleton from '../components/TableSkeleton.jsx';
import { usePageTitle } from '../components/usePageTitle.js';
import { useRequest } from '../components/useRequest.js';
import { useAuth } from '../context/AuthContext.jsx';

const PAGE_SIZE = 10;

export default function Owners() {
  usePageTitle('Property Owners');
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const page = Number(params.get('page')) || 1;
  const list = useRequest(() => api.owners({ q, page, limit: PAGE_SIZE }), `${q}|${page}`);
  const [form, setForm] = useState({ open: false, owner: null });
  const [doomed, setDoomed] = useState({ open: false, owner: null });

  const onSearch = useCallback((text) => setParams(text ? { q: text } : {}, { replace: true }), [setParams]);
  const linkTo = (n) => `?${new URLSearchParams({ ...(q && { q }), ...(n > 1 && { page: n }) })}`;
  const open = (event, id) => {
    if (!event.target.closest('a, button')) navigate(`/owners/${id}`);
  };
  const addButton = isAdmin && (
    <button type="button" className="btn" onClick={() => setForm({ open: true, owner: null })}><Plus className="icon" />Add owner</button>
  );

  const data = list.data;
  let body;
  if (list.error) body = <LoadError title="Owners didn’t load" onRetry={list.reload} />;
  else if (!data) body = <TableSkeleton />;
  else if (!data.total) {
    body = q ? (
      <Message icon={User} title="No owners match your search" action={<Link className="btn secondary" to="/owners">Clear search</Link>}>
        Check the spelling, or search by phone or email.
      </Message>
    ) : (
      <Message icon={User} title="No owners yet" action={addButton}>Owners will appear here once an admin adds them.</Message>
    );
  } else {
    body = (
      <div className="stack" aria-busy={list.loading}>
        <div className="panel">
          <table className="stacked">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Properties</th>
                {isAdmin && <th><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {data.items.map((owner) => (
                <tr key={owner.id} className="row-link" onClick={(event) => open(event, owner.id)}>
                  <td><Link to={`/owners/${owner.id}`}><strong>{owner.ownerName}</strong></Link></td>
                  <td className="num"><a className="contact" href={`tel:${owner.phone.replace(/\s/g, '')}`}><Phone className="icon" />{owner.phone}</a></td>
                  <td>{owner.email || <span className="muted">No email</span>}</td>
                  <td className="num" data-label="Properties">{owner.propertyCount}</td>
                  {isAdmin && (
                    <td>
                      <div className="row-actions">
                        <button type="button" className="icon-btn sm" aria-label={`Edit ${owner.ownerName}`} onClick={() => setForm({ open: true, owner })}><Pencil className="icon" /></button>
                        <button type="button" className="icon-btn sm" aria-label={`Delete ${owner.ownerName}`} onClick={() => setDoomed({ open: true, owner })}><Trash2 className="icon" /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={data.page} pages={data.pages} total={data.total} size={PAGE_SIZE} linkTo={linkTo} />
      </div>
    );
  }

  const closeForm = () => setForm((f) => ({ ...f, open: false }));
  const closeDoomed = () => setDoomed((d) => ({ ...d, open: false }));

  return (
    <>
      <div className="page-head">
        <h1>Property Owners</h1>
        {addButton}
      </div>
      <form role="search" className="narrow-search" onSubmit={(event) => { event.preventDefault(); onSearch(new FormData(event.currentTarget).get('q').trim()); }}>
        <SearchBox value={q} onSearch={onSearch} placeholder="Name, phone or email" />
      </form>
      {body}
      <OwnerFormDialog open={form.open} owner={form.owner} onClose={closeForm} onSaved={() => { closeForm(); list.reload(); }} />
      <DeleteOwnerDialog open={doomed.open} owner={doomed.owner} onClose={closeDoomed} onDeleted={() => { closeDoomed(); list.reload(); }} />
    </>
  );
}
