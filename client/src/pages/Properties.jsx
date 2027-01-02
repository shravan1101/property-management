import { Building2, LayoutGrid, List, ListFilter, Pencil, Plus, RefreshCw, Search, Trash2, TriangleAlert, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { api, formatPrice, priceOf, STATUSES, tidyPrice, TYPES } from '../api/index.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Dialog from '../components/Dialog.jsx';
import { PRICE_HELP, PriceField, Select, SelectField } from '../components/Field.jsx';
import Message from '../components/Message.jsx';
import Pagination from '../components/Pagination.jsx';
import { CardSkeletons, lossText, Photo, placeOf, PropertyCard, StatusBadge } from '../components/Property.jsx';
import SearchBox from '../components/SearchBox.jsx';
import { usePageTitle } from '../components/usePageTitle.js';
import { useRequest } from '../components/useRequest.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const PAGE_SIZE = 12;
// The usual choices, the custom ones in use, and whatever the address asks for.
const choicesFor = (usual, custom, current) => [...new Set([...usual, ...custom, ...(current ? [current] : [])])];
const FILTERS = ['q', 'city', 'area', 'owner', 'type', 'status', 'minPrice', 'maxPrice'];
const LABELS = { q: 'Search', city: 'City', area: 'Area', owner: 'Owner', type: 'Type', status: 'Status', minPrice: 'Min price', maxPrice: 'Max price' };
const SORTS = [
  ['createdAt-desc', 'Date added, newest'],
  ['createdAt-asc', 'Date added, oldest'],
  ['name-asc', 'Name, A to Z'],
  ['name-desc', 'Name, Z to A'],
  ['location-asc', 'Location, A to Z'],
  ['location-desc', 'Location, Z to A'],
  ['price-asc', 'Price, low to high'],
  ['price-desc', 'Price, high to low'],
];
const shortDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// One end of the price range. It applies when you leave the box or press Enter,
// so a half-typed "20 L" isn't searched for as 20.
function PriceFilter({ label, placeholder, value, onChange }) {
  const [typed, setTyped] = useState(() => tidyPrice(value));
  const [seen, setSeen] = useState(value);
  const [wrong, setWrong] = useState(false);
  // Follow the value when it changes elsewhere: a chip, Back.
  if (value !== seen) {
    setSeen(value);
    setTyped(tidyPrice(value));
    setWrong(false);
  }
  const apply = (text, valid) => {
    setWrong(!valid);
    const next = String(priceOf(text) ?? '');
    if (valid && next !== value) onChange(next);
  };
  return <PriceField label={label} placeholder={placeholder} value={typed} error={wrong ? PRICE_HELP : undefined} onChange={(text) => { setTyped(text); setWrong(false); }} onDone={apply} />;
}

function FilterSelects({ values, options, onChange, paired }) {
  const areas = options.areas.filter((a) => !values.city || a.city === values.city);
  const select = (key, label, all, choices) => (
    <SelectField label={label} value={values[key]} onChange={(event) => onChange(key, event.target.value)}>
      <option value="">{all}</option>
      {choices.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </SelectField>
  );
  const same = (list) => list.map((item) => [item, item]);
  const prices = (
    <>
      <PriceFilter label="Min price" placeholder="No min" value={values.minPrice} onChange={(price) => onChange('minPrice', price)} />
      <PriceFilter label="Max price" placeholder="No max" value={values.maxPrice} onChange={(price) => onChange('maxPrice', price)} />
    </>
  );
  return (
    <>
      {select('city', 'City', 'All cities', same(options.cities))}
      {select('area', 'Area', 'All areas', same(areas.map((a) => a.area)))}
      {select('owner', 'Owner', 'All owners', options.owners.map((o) => [o.id, o.ownerName]))}
      {select('type', 'Type', 'All types', same(choicesFor(TYPES, options.types, values.type)))}
      {select('status', 'Status', 'All statuses', same(choicesFor(STATUSES, options.statuses, values.status)))}
      {paired ? <div className="pair">{prices}</div> : prices}
    </>
  );
}

function PropertyTable({ items, isAdmin, linkState, onDelete }) {
  const navigate = useNavigate();
  const open = (event, id) => {
    if (!event.target.closest('a, button')) navigate(`/properties/${id}`, { state: linkState });
  };
  return (
    <div className="panel desktop-only">
      <table>
        <thead>
          <tr>
            <th>Property</th>
            <th>Location</th>
            <th className="hide-tablet">Owner</th>
            <th className="hide-tablet">Type</th>
            <th>Status</th>
            <th className="amount">Price</th>
            <th className="hide-tablet">Date added</th>
            {isAdmin && <th><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.propertyId} className="row-link" onClick={(event) => open(event, p.propertyId)}>
              <td>
                <div className="cell-prop">
                  <Photo property={p} />
                  <div>
                    <Link to={`/properties/${p.propertyId}`} state={linkState}>{p.propertyName}</Link>
                    <small className="num">{p.propertyId}</small>
                  </div>
                </div>
              </td>
              <td>{placeOf(p)}</td>
              <td className="hide-tablet">{p.owner?.ownerName}</td>
              <td className="hide-tablet">{p.propertyType}</td>
              <td><StatusBadge status={p.status} /></td>
              {p.price === null ? <td className="amount muted">Not set</td> : <td className="amount num">{formatPrice(p.price)}</td>}
              <td className="hide-tablet num">{shortDate(p.createdAt)}</td>
              {isAdmin && (
                <td>
                  <div className="row-actions">
                    <Link className="icon-btn sm" to={`/properties/${p.propertyId}/edit`} aria-label={`Edit ${p.propertyName}`}><Pencil className="icon" /></Link>
                    <button type="button" className="icon-btn sm" aria-label={`Delete ${p.propertyName}`} onClick={() => onDelete(p)}><Trash2 className="icon" /></button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Properties() {
  usePageTitle('All Properties');
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState(false);
  const [doomed, setDoomed] = useState(null); // the property awaiting delete confirmation
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(0); // empties price boxes holding text that never applied

  const values = Object.fromEntries(FILTERS.map((key) => [key, params.get(key) ?? '']));
  const sortValue = `${params.get('sort') ?? 'createdAt'}-${params.get('order') ?? (params.get('sort') && params.get('sort') !== 'createdAt' ? 'asc' : 'desc')}`;
  const [sort, order] = sortValue.split('-');
  const page = Number(params.get('page')) || 1;
  const table = params.get('view') === 'table';
  const filtered = FILTERS.some((key) => values[key]);
  const query = { ...values, sort, order, page, limit: PAGE_SIZE };

  const list = useRequest(() => api.properties(query), JSON.stringify(query));
  const options = useRequest(() => api.propertyFilters()).data ?? { types: [], statuses: [], cities: [], areas: [], owners: [] };

  // Writes changes to the URL. Anything other than paging goes back to page 1.
  const search = params.toString();
  const urlWith = useCallback((changes) => {
    const next = new URLSearchParams(search);
    if (!('page' in changes)) next.delete('page');
    for (const [key, value] of Object.entries(changes)) {
      if (value && !(key === 'page' && value === 1)) next.set(key, value);
      else next.delete(key);
    }
    return next;
  }, [search]);
  const update = useCallback((changes, extra) => setParams(urlWith(changes), extra), [setParams, urlWith]);
  const onSearch = useCallback((q) => update({ q }, { replace: true }), [update]);

  const setFilter = (key, value) => {
    // A new city drops an area that belongs to another one.
    const keepArea = key !== 'city' || !value || options.areas.some((a) => a.city === value && a.area === values.area);
    update(keepArea ? { [key]: value } : { [key]: value, area: '' });
  };
  const clear = () => {
    setCleared((n) => n + 1);
    update(Object.fromEntries(FILTERS.map((key) => [key, ''])));
  };
  const chipText = (key) => {
    if (key === 'owner') return options.owners.find((o) => o.id === values.owner)?.ownerName ?? '…';
    const price = key.endsWith('Price') ? priceOf(values[key]) : null;
    return price === null ? values[key] : formatPrice(price);
  };

  const remove = async () => {
    try {
      await api.deleteProperty(doomed.propertyId);
      toast('Property deleted');
      list.reload();
    } catch (error) {
      toast(error.status ? error.message : 'Couldn’t delete. Check the connection and try again.', { error: true });
    }
    setConfirming(false);
  };

  const data = list.data;
  const addButton = isAdmin && (
    <Link className="btn" to="/properties/new"><Plus className="icon" />Add property</Link>
  );
  const linkState = { list: search };

  let results;
  if (list.error) {
    results = (
      <Message icon={TriangleAlert} error title="Properties didn't load" action={<button type="button" className="btn secondary" onClick={list.reload}><RefreshCw className="icon" />Retry</button>}>
        Check that the main PC is on and connected to the same Wi-Fi, then retry.
      </Message>
    );
  } else if (!data) {
    results = <><p className="sr-only" role="status">Loading</p><CardSkeletons /></>;
  } else if (!data.total) {
    results = filtered ? (
      <Message icon={Search} title="No properties match these filters" action={<button type="button" className="btn secondary" onClick={clear}>Clear filters</button>}>
        Remove a filter or search for something else.
      </Message>
    ) : (
      <Message icon={Building2} title="No properties yet" action={addButton}>
        Properties will appear here once an admin adds them.
      </Message>
    );
  } else {
    const cards = data.items.map((p) => <PropertyCard key={p.propertyId} property={p} linkState={linkState} />);
    results = (
      <div className="stack" aria-busy={list.loading}>
        {table ? (
          <>
            <PropertyTable items={data.items} isAdmin={isAdmin} linkState={linkState} onDelete={(p) => { setDoomed(p); setConfirming(true); }} />
            <div className="grid mobile-only">{cards}</div>
          </>
        ) : (
          <div className="grid">{cards}</div>
        )}
        <Pagination page={data.page} pages={data.pages} total={data.total} size={PAGE_SIZE} linkTo={(n) => `?${urlWith({ page: n })}`} />
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>All Properties</h1>
        {addButton}
      </div>

      <form className="filters" role="search" onSubmit={(event) => { event.preventDefault(); onSearch(new FormData(event.currentTarget).get('q').trim()); }}>
        <SearchBox value={values.q} onSearch={onSearch} placeholder="Name, place, type, owner or price" />
        <FilterSelects key={cleared} values={values} options={options} onChange={setFilter} />
        <button type="button" className="btn secondary mobile-only" onClick={() => setSheet(true)}>
          <ListFilter className="icon" />Filters
        </button>
      </form>

      <div className="results">
        <div>
          <strong className="num result-count" role="status">
            {data && !list.error ? `${data.total} ${data.total === 1 ? 'property' : 'properties'}` : list.error ? '' : 'Loading properties'}
          </strong>
          {FILTERS.filter((key) => values[key]).map((key) => (
            <button type="button" className="chip" key={key} aria-label={`Remove filter, ${LABELS[key]}: ${chipText(key)}`} onClick={() => setFilter(key, '')}>
              {LABELS[key]}: {chipText(key)}<X className="icon" />
            </button>
          ))}
          {filtered && <button type="button" className="link-btn" onClick={clear}>Clear filters</button>}
        </div>
        <div className="sort">
          <label className="label desktop-only" htmlFor="sort">Sort by</label>
          <Select id="sort" aria-label="Sort by" value={sortValue} onChange={(event) => { const [s, o] = event.target.value.split('-'); update({ sort: s, order: o }); }}>
            {SORTS.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </Select>
          <div className="switch desktop-only" role="group" aria-label="View">
            <Link to={`?${urlWith({ view: '', page })}`} aria-current={table ? undefined : 'true'} aria-label="Cards"><LayoutGrid className="icon" /></Link>
            <Link to={`?${urlWith({ view: 'table', page })}`} aria-current={table ? 'true' : undefined} aria-label="Table"><List className="icon" /></Link>
          </div>
        </div>
      </div>

      {results}

      {/* Phone filters. They apply as you choose, so the count stays current. */}
      <Dialog open={sheet} onClose={() => setSheet(false)} title="Filters" className="sheet">
        <FilterSelects key={cleared} values={values} options={options} onChange={setFilter} paired />
        <div className="dialog-foot">
          <button type="button" className="btn secondary" onClick={clear}>Clear filters</button>
          <button type="button" className="btn grow" onClick={() => setSheet(false)}>Show {data?.total ?? 0} results</button>
        </div>
      </Dialog>

      <ConfirmDialog open={confirming} onClose={() => setConfirming(false)} title={`Delete ${doomed?.propertyName ?? ''}?`} action="Delete property" onConfirm={remove}>
        {doomed && lossText(doomed)}You can&apos;t undo this.
      </ConfirmDialog>
    </>
  );
}
