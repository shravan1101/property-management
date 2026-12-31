import { Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/index.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import LoadError from '../components/LoadError.jsx';
import TableSkeleton from '../components/TableSkeleton.jsx';
import { usePageTitle } from '../components/usePageTitle.js';
import { useRequest } from '../components/useRequest.js';
import UserFormDialog from '../components/UserFormDialog.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const shortDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Users() {
  usePageTitle('Manage Users');
  const { user: me, refresh } = useAuth();
  const toast = useToast();
  const list = useRequest(() => api.users());
  const [form, setForm] = useState({ open: false, user: null });
  const [doomed, setDoomed] = useState({ open: false, user: null });
  const [refused, setRefused] = useState(''); // why the last change wasn't allowed

  // After a change to your own account, ask the server who you are now.
  const reload = async (id) => {
    if (id === me.id) await refresh().catch(() => {});
    list.reload();
  };

  const change = async (user, work, done) => {
    setRefused('');
    try {
      await work();
      toast(done);
      await reload(user.id);
    } catch (error) {
      if (error.status === 409) setRefused(error.message);
      else toast(error.status ? error.message : 'Couldn’t save. Check the connection and try again.', { error: true });
    }
  };

  const toggle = (user) => change(user, () => api.updateUser(user.id, { isActive: !user.isActive }), `${user.username} ${user.isActive ? 'deactivated' : 'activated'}`);
  const closeForm = () => setForm((f) => ({ ...f, open: false }));
  const closeDoomed = () => setDoomed((d) => ({ ...d, open: false }));
  const remove = async () => {
    await change(doomed.user, () => api.deleteUser(doomed.user.id), 'User deleted');
    closeDoomed();
  };

  let body;
  if (list.error) body = <LoadError title="Users didn’t load" onRetry={list.reload} />;
  else if (!list.data) body = <TableSkeleton rows={4} />;
  else {
    body = (
      <div className="panel">
        <table className="stacked">
          <thead>
            <tr>
              <th>Username</th>
              <th className="hide-tablet">Email</th>
              <th>Role</th>
              <th>Access</th>
              <th className="hide-tablet">Date created</th>
              <th><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {list.data.items.map((user) => (
              <tr key={user.id}>
                <td><strong>{user.username}{user.id === me.id && ' (you)'}</strong></td>
                <td className="hide-tablet">{user.email}</td>
                <td data-label="Role">{user.role === 'admin' ? 'Admin' : 'Regular user'}</td>
                <td data-label="Access">{user.isActive ? 'Active' : <span className="muted">Inactive</span>}</td>
                <td className="hide-tablet num" data-label="Created">{shortDate(user.createdAt)}</td>
                <td>
                  <div className="row-actions">
                    <button type="button" className="link-btn" onClick={() => toggle(user)}>{user.isActive ? 'Deactivate' : 'Activate'}</button>
                    <button type="button" className="icon-btn sm" aria-label={`Edit ${user.username}`} onClick={() => { setRefused(''); setForm({ open: true, user }); }}><Pencil className="icon" /></button>
                    <button type="button" className="icon-btn sm" aria-label={`Delete ${user.username}`} onClick={() => setDoomed({ open: true, user })}><Trash2 className="icon" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>Manage Users</h1>
        <button type="button" className="btn" onClick={() => { setRefused(''); setForm({ open: true, user: null }); }}><Plus className="icon" />Add user</button>
      </div>
      {refused && (
        <div className="alert" role="alert">
          <TriangleAlert className="icon" />
          <div><strong>That change wasn&apos;t made</strong>{refused}</div>
        </div>
      )}
      {body}
      <UserFormDialog open={form.open} user={form.user} onClose={closeForm} onSaved={(saved) => { closeForm(); reload(saved.id); }} />
      <ConfirmDialog open={doomed.open} onClose={closeDoomed} title={`Delete ${doomed.user?.username}?`} action="Delete user" onConfirm={remove}>
        {doomed.user?.id === me.id ? 'This is your own account, so you’ll be signed out. ' : 'They won’t be able to log in any more. '}You can&apos;t undo this.
      </ConfirmDialog>
    </>
  );
}
