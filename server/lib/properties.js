import { STATUSES, TYPES } from '../config/constants.js';
import { HttpError } from '../middleware/errors.js';
import { Owner } from '../models/Owner.js';
import { Property } from '../models/Property.js';
import { priceOf } from './price.js';
import { contains, isId, pageOf, word } from './query.js';

const SORTS = {
  createdAt: ['createdAt'],
  name: ['propertyName'],
  location: ['location.city', 'location.area'],
  price: ['price'],
};
const SEARCHED = ['propertyName', 'propertyId', 'address', 'location.city', 'location.area', 'propertyType', 'status', 'description'];
const OWNER_FIELDS = 'ownerName phone email';

export async function findProperty(propertyId) {
  const property = await Property.findOne({ propertyId: String(propertyId) }).populate('owner', OWNER_FIELDS);
  if (!property) throw new HttpError(404, 'Property not found.');
  return property;
}

// One spelling for each type and status: "house" is House, and "villa" joins an
// existing "Villa". The property being saved is left out, so its own capitals can
// be corrected.
export async function oneSpelling(field, typed, ownId) {
  const name = typed.replace(/\s+/g, ' ');
  const same = (other) => other.toLowerCase() === name.toLowerCase();
  const used = () => Property.distinct(field, ownId ? { _id: { $ne: ownId } } : {});
  const usual = field === 'status' ? STATUSES : TYPES;
  return usual.find(same) ?? (await used()).find(same) ?? name;
}

// The custom types or statuses in use, in name order.
const customOnly = (values, usual) => values.filter((value) => !usual.includes(value)).sort((a, b) => a.localeCompare(b));

// Every word must be found somewhere, so "house mapusa" finds houses in Mapusa.
// A price finds the properties at exactly that price.
async function searchFor(q) {
  const words = q
    .replace(/(\d)\s+(?=(?:thousand|k|lakhs?|lacs?|l|crores?|crs?)\b)/gi, '$1') // "20 L" is one word
    .split(/\s+/)
    .map((w) => w.replace(/,+$/, ''))
    .filter(Boolean)
    .slice(0, 10);
  const each = await Promise.all(words.map(async (w) => {
    const match = contains(w);
    const owners = await Owner.find({ ownerName: match }).distinct('_id');
    const price = priceOf(w);
    return { $or: [...SEARCHED.map((field) => ({ [field]: match })), { owner: { $in: owners } }, ...(price === null ? [] : [{ price }])] };
  }));
  const price = priceOf(q); // "1 cr 20 L" is one price in two parts
  const all = each.length ? { $and: each } : {};
  return price === null ? all : { $or: [{ price }, all] };
}

// Every filter given must match.
async function filterFrom(query) {
  const filter = {};
  const [q, city, area, owner, type, status] = ['q', 'city', 'area', 'owner', 'type', 'status'].map((key) => word(query[key]));
  if (city) filter['location.city'] = city;
  if (area) filter['location.area'] = area;
  if (type) filter.propertyType = type;
  if (status) filter.status = status;
  if (owner) filter.owner = isId(owner) ? owner : null; // null matches nothing
  // A property without a price is in no price range.
  const [min, max] = ['minPrice', 'maxPrice'].map((key) => priceOf(word(query[key])));
  if (min !== null || max !== null) filter.price = { ...(min !== null && { $gte: min }), ...(max !== null && { $lte: max }) };
  return q ? { ...filter, ...(await searchFor(q)) } : filter;
}

// A plain sort would put properties without a price first when going up.
async function byPrice(filter, direction, skip, limit) {
  const rows = await Property.aggregate([
    { $match: Property.find(filter).cast() },
    { $addFields: { unpriced: { $eq: [{ $ifNull: ['$price', null] }, null] } } },
    { $sort: { unpriced: 1, price: direction, _id: direction } },
    { $skip: skip },
    { $limit: limit },
  ]);
  return Property.populate(rows.map((row) => Property.hydrate(row)), { path: 'owner', select: OWNER_FIELDS });
}

export async function listProperties(query, size = 24) {
  const filter = await filterFrom(query);
  const total = await Property.countDocuments(filter);
  const { limit, page, pages, skip } = pageOf(query, total, size);

  const sort = Object.hasOwn(SORTS, word(query.sort)) ? word(query.sort) : 'createdAt';
  const order = word(query.order) || (sort === 'createdAt' ? 'desc' : 'asc');
  const direction = order === 'desc' ? -1 : 1;
  const by = Object.fromEntries([...SORTS[sort], '_id'].map((key) => [key, direction]));

  const items = sort === 'price'
    ? await byPrice(filter, direction, skip, limit)
    : await Property.find(filter).sort(by).collation({ locale: 'en' }).skip(skip).limit(limit).populate('owner', OWNER_FIELDS);
  return { items: items.map((p) => p.toPublic()), total, page, pages };
}

export async function filterOptions() {
  const places = await Property.aggregate([{ $group: { _id: { city: '$location.city', area: '$location.area' } } }]);
  const byName = (a, b) => a.localeCompare(b);
  const owners = await Owner.find().select('ownerName').sort({ ownerName: 1 }).collation({ locale: 'en' });
  const [types, statuses] = await Promise.all([Property.distinct('propertyType'), Property.distinct('status')]);
  return {
    types: customOnly(types, TYPES),
    statuses: customOnly(statuses, STATUSES),
    cities: [...new Set(places.map((p) => p._id.city))].sort(byName),
    areas: places.map((p) => p._id).filter((p) => p.area).sort((a, b) => byName(a.area, b.area)),
    owners: owners.map(({ id, ownerName }) => ({ id, ownerName })),
  };
}

export async function dashboard() {
  const countBy = (field) => Property.aggregate([{ $group: { _id: field, count: { $sum: 1 } } }]);
  const [totalProperties, totalOwners, statuses, cities, recent] = await Promise.all([
    Property.countDocuments(),
    Owner.countDocuments(),
    countBy('$status'),
    countBy('$location.city'),
    listProperties({ limit: 6 }),
  ]);
  const found = new Map(statuses.map((s) => [s._id, s.count]));
  return {
    totalProperties,
    totalOwners,
    // The usual four always, then any custom ones in use.
    byStatus: Object.fromEntries([...STATUSES, ...customOnly([...found.keys()], STATUSES)].map((s) => [s, found.get(s) ?? 0])),
    byLocation: cities.map((c) => ({ city: c._id, count: c.count })).sort((a, b) => b.count - a.count || a.city.localeCompare(b.city)),
    recent: recent.items,
  };
}
