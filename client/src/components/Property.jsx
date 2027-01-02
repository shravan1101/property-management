// The pieces that show one property: its ID, status, photo and card.
import { Link } from 'react-router';
import { coverOf } from '../api/media.js';
import { formatPrice } from '../api/price.js';
import none from '../assets/none.svg';

const DOTS = { Available: 'available', Occupied: 'occupied', Sold: 'sold', 'Under Maintenance': 'maintenance' };
// A custom status gets the grey dot.
export const statusClass = (status) => DOTS[status] ?? 'custom';

export const StatusBadge = ({ status, children }) => <span className={`status ${statusClass(status)}`}>{status}{children}</span>;

export const IdPlate = ({ id, large }) => (
  <span className={`plate${large ? ' lg' : ''}`}><span>{id}</span></span>
);

export const Price = ({ price, large }) => (
  price === null || price === undefined
    ? <p className="price is-empty">Price not set</p>
    : <p className={`price num${large ? ' lg' : ''}`}>{formatPrice(price)}</p>
);

export function Photo({ property }) {
  const cover = coverOf(property);
  return <img className="photo" src={cover ? cover.url : none} alt={cover ? '' : 'No photo'} loading="lazy" />;
}

export const placeOf = ({ location }) => [location.area, location.city].filter(Boolean).join(', ');

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// What deleting a property takes with it, for the confirmation.
export function lossText(property) {
  const photos = property.media.filter((m) => m.kind === 'image').length;
  const videos = property.media.length - photos;
  const parts = [photos && count(photos, 'photo'), videos && count(videos, 'video')].filter(Boolean);
  return parts.length ? `This also deletes its ${parts.join(' and ')}. ` : '';
}

export function PropertyCard({ property, linkState }) {
  return (
    <article className="card">
      <div className="card-photo">
        <Photo property={property} />
        <IdPlate id={property.propertyId} />
      </div>
      <div className="card-body">
        <h3><Link to={`/properties/${property.propertyId}`} state={linkState}>{property.propertyName}</Link></h3>
        <p>{placeOf(property)}</p>
        <p className="small muted">Owned by {property.owner?.ownerName}</p>
        <Price price={property.price} />
        <div className="card-foot">
          <StatusBadge status={property.status} />
          <span className="small muted">{property.propertyType}</span>
        </div>
      </div>
    </article>
  );
}

export function CardSkeletons({ count = 6 }) {
  return (
    <div className="grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="card" key={i}>
          <div className="card-photo" />
          <div className="card-body skeleton-body">
            <div className="skel" style={{ width: '70%', height: 16 }} />
            <div className="skel" style={{ width: '50%', height: 12 }} />
            <div className="skel" style={{ width: '40%', height: 12 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
