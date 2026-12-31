// Where a photo or video is loaded from. With the real server this becomes
// `/api/properties/${propertyId}/media/${media.id}`.
import apartment from '../assets/apartment.svg';
import commercial from '../assets/commercial.svg';
import garden from '../assets/garden.svg';
import house from '../assets/house.svg';
import interior from '../assets/interior.svg';
import land from '../assets/land.svg';
import walkthrough from '../assets/walkthrough.webm';
import gardenTour from '../assets/garden-tour.webm';

const SAMPLES = { apartment, commercial, garden, house, interior, land, walkthrough, 'garden-tour': gardenTour };

export const mediaUrl = (media) => SAMPLES[media.url] ?? media.url;

export const coverOf = (property) => property.media.find((m) => m.id === property.coverMediaId);
