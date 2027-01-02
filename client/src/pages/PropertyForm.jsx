import { ChevronLeft, Image, Plus, RefreshCw, Trash2, TriangleAlert, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate } from 'react-router';
import { api, MAX_CUSTOM, priceOf, STATUSES, tidyPrice, TYPES } from '../api/index.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Dialog from '../components/Dialog.jsx';
import { PRICE_HELP, PriceField, SelectField, TextAreaField, TextField } from '../components/Field.jsx';
import MediaManager from '../components/MediaManager.jsx';
import Message from '../components/Message.jsx';
import OwnerFormDialog from '../components/OwnerFormDialog.jsx';
import OwnerPicker from '../components/OwnerPicker.jsx';
import { IdPlate, lossText } from '../components/Property.jsx';
import { coverItem, existingItem } from '../components/uploads.js';
import { usePageTitle } from '../components/usePageTitle.js';
import { useRequest } from '../components/useRequest.js';
import { useToast } from '../context/ToastContext.jsx';

const NUMBERS = ['size', 'bedrooms', 'bathrooms', 'floors', 'parking', 'yearBuilt'];
const NOT_FOR_LAND = ['bedrooms', 'bathrooms', 'floors'];
const UNITS = ['sq m', 'sq ft', 'acres', 'hectares'];
const OFFLINE = 'Couldn’t save. Check the connection and try again.';
const CUSTOM = 'Custom'; // the menu entry that opens a box to type your own

// Each menu with a Custom box: the menu's field and the box's field.
const BOXES = { propertyType: 'customType', status: 'customStatus' };
const chosen = (values, name) => (values[name] === CUSTOM ? values[BOXES[name]].trim() : values[name]);
const isLand = (values) => chosen(values, 'propertyType').toLowerCase() === 'land';

function startingValues(property) {
  const specs = property?.specifications ?? {};
  return {
    propertyName: property?.propertyName ?? '',
    propertyType: property?.propertyType ?? '',
    customType: '',
    customStatus: '',
    status: property?.status ?? 'Available',
    price: tidyPrice(property?.price ?? ''),
    description: property?.description ?? '',
    city: property?.location.city ?? '',
    area: property?.location.area ?? '',
    address: property?.address ?? '',
    sizeUnit: specs.sizeUnit ?? UNITS[0],
    ...Object.fromEntries(NUMBERS.map((key) => [key, specs[key] ?? ''])),
    extra: (specs.extra ?? []).map((e, i) => ({ ...e, key: i })),
  };
}

function check(values, owner) {
  const errors = {};
  const need = (key, message) => { if (!String(values[key]).trim()) errors[key] = message; };
  need('propertyName', 'Enter a name.');
  need('propertyType', 'Choose a type.');
  if (values.propertyType === CUSTOM) need('customType', 'Enter the type.');
  if (values.status === CUSTOM) need('customStatus', 'Enter the status.');
  if (values.price.trim() && priceOf(values.price) === null) errors.price = PRICE_HELP;
  need('city', 'Enter the city.');
  need('address', 'Enter the complete address.');
  if (!owner) errors.ownerId = 'Choose an owner.';
  for (const key of NUMBERS) {
    const raw = String(values[key]).trim().replace(/,/g, '');
    if (isLand(values) && NOT_FOR_LAND.includes(key)) continue;
    if (raw && !(Number(raw) >= 0)) errors[key] = 'Use a number, or leave it empty.';
  }
  const year = Number(values.yearBuilt);
  if (values.yearBuilt !== '' && !errors.yearBuilt && (year < 1000 || year > 2100)) errors.yearBuilt = 'Enter a year such as 1998.';
  return errors;
}

function payload(values, owner) {
  const number = (key) => {
    const raw = String(values[key]).trim().replace(/,/g, '');
    return raw === '' || (isLand(values) && NOT_FOR_LAND.includes(key)) ? null : Number(raw);
  };
  return {
    propertyName: values.propertyName,
    propertyType: chosen(values, 'propertyType'),
    status: chosen(values, 'status'),
    ownerId: owner.id,
    location: { city: values.city, area: values.area },
    address: values.address,
    price: priceOf(values.price), // null when left empty
    description: values.description,
    specifications: {
      ...Object.fromEntries(NUMBERS.map((key) => [key, number(key)])),
      sizeUnit: values.sizeUnit,
      extra: values.extra.map(({ label, value }) => ({ label: label.trim(), value: value.trim() })).filter((e) => e.label && e.value),
    },
  };
}

const snapshot = (values, owner, items, coverKey) =>
  JSON.stringify([values, owner?.id, items.map((i) => [i.key, i.url]), coverItem(items, coverKey)?.key]);

function Section({ title, note, children }) {
  return (
    <section className="form-section">
      <div>
        <h2>{title}</h2>
        <p>{note}</p>
      </div>
      {children}
    </section>
  );
}

function PropertyForm({ property }) {
  const toast = useToast();
  const navigate = useNavigate();
  const editing = Boolean(property);

  const [values, setValues] = useState(() => startingValues(property));
  const [owner, setOwner] = useState(property?.owner ?? null);
  const [items, setItems] = useState(() => (property?.media ?? []).map(existingItem));
  const [coverKey, setCoverKey] = useState(property?.coverMediaId ?? null);
  const [removed, setRemoved] = useState([]); // ids of saved files to delete
  const [rejected, setRejected] = useState([]);
  const [errors, setErrors] = useState({});
  const [refused, setRefused] = useState(0); // counts saves stopped by field errors
  const [busy, setBusy] = useState(false);
  const [savedId, setSavedId] = useState(property?.propertyId ?? null);
  const [failures, setFailures] = useState(0);
  const [dialog, setDialog] = useState(null); // 'owner', 'delete' or 'discard'
  const [initial] = useState(() => snapshot(values, owner, items, coverKey));
  const form = useRef(null);
  const nextRow = useRef(values.extra.length);
  const done = useRef(false); // set just before leaving on purpose

  // Offered: the usual ones, custom ones already in use, and this property's own.
  const used = useRequest(() => api.propertyFilters()).data;
  const offered = (usual, custom = [], own) => [...new Set([...usual, ...custom, ...(own ? [own] : [])])];
  const types = offered(TYPES, used?.types.filter((t) => t !== 'Other'), property?.propertyType); // Other left the list
  const statuses = offered(STATUSES, used?.statuses, property?.status);

  const dirty = snapshot(values, owner, items, coverKey) !== initial || removed.length > 0;
  const blocker = useBlocker(({ currentLocation, nextLocation }) => !done.current && dirty && currentLocation.pathname !== nextLocation.pathname);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => { if (!done.current) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // After a failed save, move to the first marked field.
  useEffect(() => {
    if (refused) form.current.querySelector('[aria-invalid="true"]')?.focus();
  }, [refused]);

  const clearError = (name) => setErrors((all) => (all[name] ? { ...all, [name]: undefined } : all));
  const refuse = (found) => {
    setErrors(found);
    setRefused((n) => n + 1);
  };

  const leave = (to, options) => {
    done.current = true;
    navigate(to, options);
  };
  const bind = (name) => ({ value: values[name], error: errors[name], onChange: (e) => {
    setValues((v) => ({ ...v, [name]: e.target.value }));
    clearError(name);
  } });
  const row = (key, field, value) => setValues((v) => ({ ...v, extra: v.extra.map((e) => (e.key === key ? { ...e, [field]: value } : e)) }));
  const patch = (key, changes) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...changes } : i)));

  const removeItem = (item) => {
    if (item.mediaId) setRemoved((ids) => [...ids, item.mediaId]);
    if (item.pending && item.url.startsWith('blob:')) URL.revokeObjectURL(item.url);
    setItems((list) => list.filter((i) => i.key !== item.key));
  };

  // Saves the details, then the files one at a time.
  const save = async (event) => {
    event.preventDefault();
    const found = check(values, owner);
    if (Object.keys(found).length) {
      refuse(found);
      return;
    }
    setErrors({});
    setBusy(true);
    setFailures(0);
    try {
      const body = payload(values, owner);
      const saved = savedId ? await api.updateProperty(savedId, body) : await api.createProperty(body);
      const id = saved.propertyId;
      setSavedId(id);
      for (const mediaId of removed) await api.deleteMedia(id, mediaId);
      setRemoved([]);

      const cover = coverItem(items, coverKey);
      let coverId = cover?.mediaId ?? null;
      let failed = 0;
      for (const item of items.filter((i) => i.pending)) {
        try {
          const after = await api.uploadMedia(id, item.file, { replaces: item.mediaId, onProgress: (progress) => patch(item.key, { progress, failed: undefined }) });
          const mediaId = item.mediaId ?? after.media.at(-1).id;
          patch(item.key, { mediaId, pending: false, progress: undefined });
          if (item.key === cover?.key) coverId = mediaId;
        } catch (error) {
          failed += 1;
          patch(item.key, { progress: undefined, failed: error.status ? error.message : 'The upload didn’t finish.' });
        }
      }
      if (coverId) await api.setCover(id, coverId);

      if (failed) {
        setFailures(failed);
        setBusy(false);
        return;
      }
      toast(editing ? 'Property saved' : `${id} added`);
      leave(`/properties/${id}`);
    } catch (error) {
      if (error.fields) {
        // The server's message about something typed belongs under the box it was typed in.
        const fields = { ...error.fields };
        for (const [menu, box] of Object.entries(BOXES)) {
          if (values[menu] !== CUSTOM || !fields[menu]) continue;
          fields[box] = fields[menu];
          delete fields[menu];
        }
        refuse(fields);
      }
      toast(error.status ? error.message : OFFLINE, { error: true });
      setBusy(false);
    }
  };

  const remove = async () => {
    try {
      await api.deleteProperty(savedId);
      toast('Property deleted');
      leave('/properties', { replace: true });
    } catch (error) {
      toast(error.status ? error.message : 'Couldn’t delete. Check the connection and try again.', { error: true });
      setDialog(null);
    }
  };

  const land = isLand(values);
  const back = editing ? `/properties/${property.propertyId}` : '/properties';

  return (
    <>
      <Link className="back" to={back}><ChevronLeft className="icon" />{editing ? property.propertyName : 'All Properties'}</Link>
      <div className="page-head">
        <h1>{editing ? `Edit ${property.propertyName}` : 'Add property'}</h1>
        {editing && <IdPlate id={property.propertyId} large />}
      </div>

      {failures > 0 && (
        <div className="alert" role="alert">
          <TriangleAlert className="icon" />
          <div>
            <strong>Property saved, but {failures} {failures === 1 ? 'file' : 'files'} didn&apos;t upload</strong>
            Retry below, or <button type="button" className="link-btn" onClick={() => leave(`/properties/${savedId}`)}>continue without {failures === 1 ? 'it' : 'them'}</button>.
          </div>
        </div>
      )}

      <form ref={form} id="property-form" noValidate onSubmit={save}>
        <Section title="Basics" note={editing ? 'The property ID can’t be changed.' : 'The property ID is created when you save.'}>
          <div className="fields">
            <TextField label="Property name (required)" placeholder="For example, Lake View House" {...bind('propertyName')} />
            <div className="half choice">
              <SelectField label="Type (required)" {...bind('propertyType')}>
                <option value="" hidden>Choose a type</option>
                {types.map((t) => <option key={t}>{t}</option>)}
                <option>{CUSTOM}</option>
              </SelectField>
              {values.propertyType === CUSTOM && <TextField label="Custom type (required)" placeholder="For example, Villa" maxLength={MAX_CUSTOM} autoFocus {...bind('customType')} />}
            </div>
            <div className="half choice">
              <SelectField label="Status (required)" {...bind('status')}>
                {statuses.map((s) => <option key={s}>{s}</option>)}
                <option>{CUSTOM}</option>
              </SelectField>
              {values.status === CUSTOM && <TextField label="Custom status (required)" placeholder="For example, Reserved" maxLength={MAX_CUSTOM} autoFocus {...bind('customStatus')} />}
            </div>
            <div className="half">
              <PriceField label="Price" placeholder="For example, 45 L or 45,00,000" value={values.price} error={errors.price}
                onChange={(price) => { setValues((v) => ({ ...v, price })); clearError('price'); }}
                onDone={(price, valid) => { if (!valid) setErrors((all) => ({ ...all, price: PRICE_HELP })); }} />
            </div>
            <TextAreaField label="Description" placeholder="Condition, access and anything worth knowing" {...bind('description')} />
          </div>
        </Section>

        <Section title="Location" note="City and area are used in search and filters.">
          <div className="fields">
            <div className="half"><TextField label="City (required)" placeholder="Marlow" {...bind('city')} /></div>
            <div className="half"><TextField label="Area" placeholder="Lakeside" {...bind('area')} /></div>
            <TextAreaField label="Complete address (required)" placeholder="Building, street, area, city and postcode" {...bind('address')} />
          </div>
        </Section>

        <Section title="Owner" note="Choose an existing owner or add a new one.">
          <div className="fields">
            <OwnerPicker owner={owner} onChange={(next) => { setOwner(next); clearError('ownerId'); }} error={errors.ownerId} />
            <button type="button" className="btn secondary" onClick={() => setDialog('owner')}><Plus className="icon" />Add new owner</button>
          </div>
        </Section>

        <Section title="Specifications" note="Leave anything that doesn’t apply empty. Land has no bedrooms, bathrooms or floors.">
          <div className="fields">
            <div className="third"><TextField label="Size" inputMode="decimal" placeholder="0" {...bind('size')} /></div>
            <div className="third">
              <SelectField label="Unit" {...bind('sizeUnit')}>
                {UNITS.map((u) => <option key={u}>{u}</option>)}
              </SelectField>
            </div>
            {!land && (
              <>
                <div className="third"><TextField label="Bedrooms" inputMode="numeric" placeholder="0" {...bind('bedrooms')} /></div>
                <div className="third"><TextField label="Bathrooms" inputMode="numeric" placeholder="0" {...bind('bathrooms')} /></div>
                <div className="third"><TextField label="Floors" inputMode="numeric" placeholder="0" {...bind('floors')} /></div>
              </>
            )}
            <div className="third"><TextField label="Parking spaces" inputMode="numeric" placeholder="0" {...bind('parking')} /></div>
            <div className="third"><TextField label="Year built" inputMode="numeric" placeholder="1998" {...bind('yearBuilt')} /></div>
            {values.extra.map((e) => (
              <div className="extra" key={e.key}>
                <TextField label="Detail" placeholder="Heating" value={e.label} onChange={(event) => row(e.key, 'label', event.target.value)} />
                <TextField label="Value" placeholder="Gas boiler" value={e.value} onChange={(event) => row(e.key, 'value', event.target.value)} />
                <button type="button" className="icon-btn link-btn is-danger" aria-label="Remove this detail" onClick={() => setValues((v) => ({ ...v, extra: v.extra.filter((x) => x.key !== e.key) }))}>
                  <X className="icon" />
                </button>
              </div>
            ))}
            <button type="button" className="btn quiet" onClick={() => { const key = nextRow.current++; setValues((v) => ({ ...v, extra: [...v.extra, { key, label: '', value: '' }] })); }}>
              <Plus className="icon" />{values.extra.length ? 'Add another detail' : 'Add a detail'}
            </button>
          </div>
        </Section>

        <Section title="Photos and videos" note="Images up to 10 MB: JPG, PNG or WebP. Videos up to 500 MB: MP4 or WebM.">
          <MediaManager items={items} coverKey={coverKey} rejected={rejected} disabled={busy} onItems={setItems} onCover={setCoverKey} onRejected={setRejected} onRemove={removeItem} />
        </Section>
      </form>

      {editing && (
        <button type="button" className="btn secondary mobile-only text-danger" onClick={() => setDialog('delete')}>
          <Trash2 className="icon" />Delete property
        </button>
      )}

      <div className="form-bar">
        {editing && (
          <button type="button" className="btn quiet-danger" disabled={busy} onClick={() => setDialog('delete')}>Delete property</button>
        )}
        <button type="button" className="btn secondary push" disabled={busy} onClick={() => navigate(back)}>Cancel</button>
        <button type="submit" form="property-form" className={`btn save${busy ? ' is-loading' : ''}`} disabled={busy}>
          {busy ? 'Saving' : failures ? <><RefreshCw className="icon" />Retry upload</> : editing ? 'Save changes' : 'Save property'}
        </button>
      </div>

      {/* Outside the property form: a form can't sit inside another. */}
      <OwnerFormDialog open={dialog === 'owner'} onClose={() => setDialog(null)} onSaved={(saved) => { setOwner(saved); clearError('ownerId'); setDialog(null); }} />
      {editing && (
        <ConfirmDialog open={dialog === 'delete'} onClose={() => setDialog(null)} title={`Delete ${property.propertyName}?`} action="Delete property" onConfirm={remove}>
          {lossText(property)}You can&apos;t undo this.
        </ConfirmDialog>
      )}
      <Dialog open={blocker.state === 'blocked'} onClose={() => blocker.reset?.()} title="Discard your changes?">
        <p>You have changes that haven&apos;t been saved.</p>
        <div className="dialog-foot">
          <button type="button" className="btn secondary" data-autofocus onClick={() => blocker.reset()}>Keep editing</button>
          <button type="button" className="btn danger" onClick={() => blocker.proceed()}>Discard changes</button>
        </div>
      </Dialog>
    </>
  );
}

export function NewProperty() {
  usePageTitle('Add property');
  return <PropertyForm />;
}

export function EditProperty({ id }) {
  usePageTitle('Edit property');
  const request = useRequest(() => api.property(id), id);
  if (request.error) {
    const missing = request.error.status === 404;
    return (
      <Message
        icon={missing ? Image : TriangleAlert}
        level="h1"
        error={!missing}
        title={missing ? 'Property not found' : 'This property didn’t load'}
        action={missing ? <Link className="btn" to="/properties">View all properties</Link> : <button type="button" className="btn secondary" onClick={request.reload}><RefreshCw className="icon" />Retry</button>}
      >
        {missing ? `${id} doesn’t exist, or it has been deleted.` : 'Check that the main PC is on and connected to the same Wi-Fi, then retry.'}
      </Message>
    );
  }
  if (!request.data) return <p className="muted" role="status">Loading</p>;
  return <PropertyForm property={request.data} />;
}
