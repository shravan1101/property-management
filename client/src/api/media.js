// Where a photo or video is loaded from. With the real server this becomes
// `/api/properties/${propertyId}/media/${media.id}`.
import apartment from '../assets/apartment.svg';
import commercial from '../assets/commercial.svg';
import garden from '../assets/garden.svg';
import house from '../assets/house.svg';
import interior from '../assets/interior.svg';
import land from '../assets/land.svg';

const SAMPLES = { apartment, commercial, garden, house, interior, land };

export const mediaUrl = (media) => SAMPLES[media.url] ?? media.url;

export const coverOf = (property) => property.media.find((m) => m.id === property.coverMediaId);
