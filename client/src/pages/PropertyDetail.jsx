import { ChevronLeft, Image, Mail, Pencil, Phone, RefreshCw, Trash2, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { api } from '../api/index.js';
import { coverOf } from '../api/media.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import MediaViewer from '../components/MediaViewer.jsx';
import Message from '../components/Message.jsx';
import { IdPlate, lossText, placeOf, Price, StatusBadge } from '../components/Property.jsx';
import { usePageTitle } from '../components/usePageTitle.js';
import { useRequest } from '../components/useRequest.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const THUMBS = 6;
const longDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function specsOf({ size, sizeUnit, bedrooms, bathrooms, floors, parking, yearBuilt, extra = [] }) {
  const has = (v) => v !== null && v !== undefined && v !== '';
  return [
    ['Size', has(size) && `${Number(size).toLocaleString('en-GB')} ${sizeUnit ?? ''}`],
    ['Bedrooms', bedrooms],
    ['Bathrooms', bathrooms],
    ['Floors', floors],
    ['Parking', has(parking) && `${parking} ${parking === 1 ? 'space' : 'spaces'}`],
    ['Year built', yearBuilt],
    ...extra.map((e) => [e.label, e.value]),
  ].filter(([, value]) => has(value) && value !== false);
}

function Gallery({ photos, cover }) {
  const [viewing, setViewing] = useState(null);
  // The main image comes first.
  const ordered = cover ? [cover, ...photos.filter((p) => p.id !== cover.id)] : photos;
  const more = ordered.length - THUMBS;
  const open = (i) => `Open photo ${i + 1} of ${ordered.length}`;
  return (
    <>
      <div className="gallery">
        <button type="button" className="hero" aria-label={open(0)} onClick={() => setViewing(0)}>
          <img className="photo" src={ordered[0].url} alt="" />
        </button>
        {ordered.length > 1 && (
          <div className="thumbs">
            {ordered.slice(0, THUMBS).map((photo, i) => (more > 0 && i === THUMBS - 1 ? (
              <button type="button" key={photo.id} aria-label="See the other photos" onClick={() => setViewing(i)}>
                <span className="desktop-only">+{more + 1} more</span>
                <span className="mobile-only">+{more + 2}</span>
              </button>
            ) : (
              <button type="button" key={photo.id} className={i === 4 && more > 0 ? 'wide-thumb' : ''} aria-label={open(i)} onClick={() => setViewing(i)}>
                <img className="photo" src={photo.url} alt="" />
              </button>
            )))}
          </div>
        )}
      </div>
      <MediaViewer photos={ordered} index={viewing} onChange={setViewing} />
    </>
  );
}

function Videos({ videos }) {
  const [chosen, setChosen] = useState(videos[0].id);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const video = videos.find((v) => v.id === chosen) ?? videos[0];
  const show = (id) => { setChosen(id); setFailed(false); };
  return (
    <section>
      <h2>Videos</h2>
      {failed ? (
        <div className="message-box video-error">
          <Message icon={TriangleAlert} error title="This video can't play" action={<button type="button" className="btn secondary" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}><RefreshCw className="icon" />Try again</button>}>
            The file may be missing or damaged on the main PC. Try again, or ask an admin to replace it.
          </Message>
        </div>
      ) : (
        <video key={`${video.id}-${attempt}`} className="player" src={video.url} controls preload="metadata" onError={() => setFailed(true)} aria-label={video.originalName} />
      )}
      {videos.length > 1 && (
        <p className="video-list">
          {videos.map((v) => (v.id === video.id
            ? <strong key={v.id} aria-current="true">{v.originalName}</strong>
            : <button type="button" className="link-btn" key={v.id} onClick={() => show(v.id)}>{v.originalName}</button>))}
        </p>
      )}
    </section>
  );
}

function Loading() {
  return (
    <div className="stack">
      <p className="sr-only" role="status">Loading</p>
      <div className="skel" style={{ width: 'min(320px, 100%)', height: 32 }} />
      <div className="skel" style={{ width: 200, height: 20 }} />
      <div className="detail">
        <div className="detail-main" style={{ gap: 8 }}>
          <div className="skel" style={{ width: '100%', height: 440 }} />
          <div className="skel" style={{ width: '100%', height: 84 }} />
        </div>
        <div className="detail-side" style={{ gap: 12 }}>
          {[40, 100, 80, 60].map((w) => <div key={w} className="skel" style={{ width: `${w}%`, height: 20 }} />)}
        </div>
      </div>
    </div>
  );
}

export default function PropertyDetail({ id }) {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const request = useRequest(() => api.property(id), id);
  const property = request.data;
  // Back to the list with the same filters and page.
  const search = useLocation().state?.list;
  const listUrl = search ? `/properties?${search}` : '/properties';
  usePageTitle(property?.propertyName ?? 'Property');

  const remove = async () => {
    try {
      await api.deleteProperty(id);
      toast('Property deleted');
      navigate(listUrl, { replace: true });
    } catch (error) {
      toast(error.status ? error.message : 'Couldn’t delete. Check the connection and try again.', { error: true });
      setConfirming(false);
    }
  };

  const back = <Link className="back" to={listUrl}><ChevronLeft className="icon" />All Properties</Link>;

  if (request.error?.status === 404) {
    return (
      <>
        {back}
        <Message icon={Image} level="h1" title="Property not found" action={<Link className="btn" to="/properties">View all properties</Link>}>
          {id} doesn&apos;t exist, or it has been deleted.
        </Message>
      </>
    );
  }
  if (request.error) {
    return (
      <>
        {back}
        <Message icon={TriangleAlert} level="h1" error title="This property didn't load" action={<button type="button" className="btn secondary" onClick={request.reload}><RefreshCw className="icon" />Retry</button>}>
          Check that the main PC is on and connected to the same Wi-Fi, then retry.
        </Message>
      </>
    );
  }
  if (!property) return <>{back}<Loading /></>;

  const photos = property.media.filter((m) => m.kind === 'image');
  const videos = property.media.filter((m) => m.kind === 'video');
  const specs = specsOf(property.specifications);
  const { owner } = property;

  return (
    <>
      {back}
      <div className="stack">
        <div className="page-head">
          <div>
            <h1>{property.propertyName}</h1>
            <Price price={property.price} large />
            <div className="prop-meta">
              <IdPlate id={property.propertyId} />
              <StatusBadge status={property.status} />
              <span>{property.propertyType}</span>
            </div>
          </div>
          {isAdmin && (
            <div className="actions">
              <Link className="btn secondary" to={`/properties/${property.propertyId}/edit`}><Pencil className="icon" />Edit</Link>
              <button type="button" className="btn secondary" onClick={() => setConfirming(true)}><Trash2 className="icon" />Delete</button>
            </div>
          )}
        </div>

        <div className="detail">
          <div className="detail-main">
            {photos.length > 0 && <Gallery photos={photos} cover={coverOf(property)} />}
            {!property.media.length && (
              <div className="message-box">
                <Message icon={Image} title="No photos or videos yet" action={isAdmin && <Link className="btn secondary" to={`/properties/${property.propertyId}/edit`}>Add photos and videos</Link>}>
                  They will appear here once an admin adds them.
                </Message>
              </div>
            )}
            {property.description && (
              <section className="prose">
                <h2>Description</h2>
                <p>{property.description}</p>
              </section>
            )}
            {specs.length > 0 && (
              <section>
                <h2>Specifications</h2>
                <dl className="specs">
                  {specs.map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="num">{value}</dd></div>)}
                </dl>
              </section>
            )}
          </div>

          <div className="detail-side">
            <section>
              <h2>Location</h2>
              <strong>{placeOf(property)}</strong>
              <p>{property.address}</p>
            </section>
            <section>
              <h2>Owner</h2>
              <strong>{owner.ownerName}</strong>
              <a className="contact" href={`tel:${owner.phone.replace(/\s/g, '')}`}><Phone className="icon" />{owner.phone}</a>
              {owner.email && <a className="contact" href={`mailto:${owner.email}`}><Mail className="icon" />{owner.email}</a>}
              <Link className="contact view-owner" to={`/owners/${owner.id}`}>View owner</Link>
            </section>
            <p className="small muted">Added {longDate(property.createdAt)}<br />Last updated {longDate(property.updatedAt)}</p>
          </div>

          {property.media.length > 0 && (
            <div className="detail-more">
              {videos.length > 0 ? <Videos videos={videos} /> : <section><h2>Videos</h2><p className="muted">No videos yet.</p></section>}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog open={confirming} onClose={() => setConfirming(false)} title={`Delete ${property.propertyName}?`} action="Delete property" onConfirm={remove}>
        {lossText(property)}You can&apos;t undo this.
      </ConfirmDialog>
    </>
  );
}
