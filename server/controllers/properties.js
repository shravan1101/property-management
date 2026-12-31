import { oneAtATime } from '../lib/lock.js';
import { dashboard, filterOptions, findProperty, listProperties } from '../lib/properties.js';
import { HttpError, CHECK_FIELDS } from '../middleware/errors.js';
import { nextPropertyId } from '../models/Counter.js';
import { Owner } from '../models/Owner.js';
import { Property } from '../models/Property.js';
import { parse } from '../validation/parse.js';
import { property as propertySchema } from '../validation/property.js';

export const getDashboard = async (req, res) => res.json(await dashboard());
export const getProperties = async (req, res) => res.json(await listProperties(req.query));
export const getFilters = async (req, res) => res.json(await filterOptions());
export const getProperty = async (req, res) => res.json((await findProperty(req.params.propertyId)).toPublic());

// Returns what to save, once the owner is known to exist.
async function details(body) {
  const { ownerId, ...data } = parse(propertySchema, body);
  const owner = await Owner.findById(ownerId);
  if (!owner) throw new HttpError(400, CHECK_FIELDS, { ownerId: 'Choose an owner.' });
  return { ...data, owner };
}

export async function createProperty(req, res) {
  const property = await oneAtATime(async () => {
    const data = await details(req.body);
    return Property.create({ ...data, propertyId: await nextPropertyId() });
  });
  res.status(201).json(property.toPublic());
}

export async function updateProperty(req, res) {
  const property = await oneAtATime(async () => {
    const found = await findProperty(req.params.propertyId);
    found.set(await details(req.body));
    return found.save();
  });
  res.json(property.toPublic());
}

export async function deleteProperty(req, res) {
  await oneAtATime(async () => {
    const property = await findProperty(req.params.propertyId);
    await property.deleteOne();
  });
  res.status(204).end();
}
