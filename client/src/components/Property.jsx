// The pieces that show one property: number plate, status, photo and card.
import { Link } from 'react-router';
import { coverOf, mediaUrl } from '../api/media.js';
import none from '../assets/none.svg';

export const StatusBadge = ({ status }) => (
  <span className={`status ${status === 'Under Maintenance' ? 'maintenance' : status.toLowerCase()}`}>{status}</span>
);

export const IdPlate = ({ id, large }) => (
  <span className={`plate${large ? ' lg' : ''}`}><span>{id}</span></span>
);

export function Photo({ property }) {
  const cover = coverOf(property);
  return <img className={`photo${cover ? '' : ' is-none'}`} src={cover ? mediaUrl(cover) : none} alt={cover ? '' : 'No photo'} loading="lazy" />;
}

export const placeOf = ({ location }) => [location.area, location.city].filter(Boolean).join(', ');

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
