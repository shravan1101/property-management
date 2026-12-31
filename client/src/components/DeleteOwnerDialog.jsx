import { api } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import Dialog from './Dialog.jsx';

export const blockedText = (count) => `This owner still has ${count} ${count === 1 ? 'property' : 'properties'}. Give them a new owner or delete them first.`;

// Explains why an owner with properties can't go; otherwise asks first.
export default function DeleteOwnerDialog({ open, owner, onClose, onDeleted }) {
  const toast = useToast();
  const blocked = owner?.propertyCount > 0;

  const remove = async () => {
    try {
      await api.deleteOwner(owner.id);
      toast('Owner deleted');
      onDeleted();
    } catch (error) {
      toast(error.status ? error.message : 'Couldn’t delete. Check the connection and try again.', { error: true });
      onClose();
    }
  };

  return (
    <>
      <Dialog open={open && blocked} onClose={onClose} title={`${owner?.ownerName} can’t be deleted yet`}>
        <p>{blockedText(owner?.propertyCount)}</p>
        <div className="dialog-foot">
          <button type="button" className="btn" data-autofocus onClick={onClose}>OK</button>
        </div>
      </Dialog>
      <ConfirmDialog open={open && !blocked} onClose={onClose} title={`Delete ${owner?.ownerName}?`} action="Delete owner" onConfirm={remove}>
        You can&apos;t undo this.
      </ConfirmDialog>
    </>
  );
}
