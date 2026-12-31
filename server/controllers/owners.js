import { oneAtATime } from '../lib/lock.js';
import { contains, isId, pageOf, word } from '../lib/query.js';
import { HttpError } from '../middleware/errors.js';
import { Owner } from '../models/Owner.js';
import { Property } from '../models/Property.js';
import { owner as ownerSchema } from '../validation/owner.js';
import { parse } from '../validation/parse.js';

async function findOwner(id) {
  const owner = isId(id) && (await Owner.findById(id));
  if (!owner) throw new HttpError(404, 'Owner not found.');
  return owner;
}

async function withCounts(owners) {
  const counts = await Property.aggregate([
    { $match: { owner: { $in: owners.map((o) => o._id) } } },
    { $group: { _id: '$owner', total: { $sum: 1 } } },
  ]);
  const totals = new Map(counts.map((c) => [String(c._id), c.total]));
  return owners.map((o) => ({ ...o.toPublic(), propertyCount: totals.get(o.id) ?? 0 }));
}

export async function listOwners(req, res) {
  const q = word(req.query.q);
  const filter = q ? { $or: ['ownerName', 'phone', 'email'].map((key) => ({ [key]: contains(q) })) } : {};
  const total = await Owner.countDocuments(filter);
  const { limit, page, pages, skip } = pageOf(req.query, total, 10);
  const owners = await Owner.find(filter).sort({ ownerName: 1, _id: 1 }).collation({ locale: 'en' }).skip(skip).limit(limit);
  res.json({ items: await withCounts(owners), total, page, pages });
}

export async function getOwner(req, res) {
  const [owner] = await withCounts([await findOwner(req.params.id)]);
  res.json(owner);
}

export async function createOwner(req, res) {
  const owner = await Owner.create(parse(ownerSchema, req.body));
  res.status(201).json({ ...owner.toPublic(), propertyCount: 0 });
}

export async function updateOwner(req, res) {
  const owner = await findOwner(req.params.id);
  await owner.set(parse(ownerSchema, req.body)).save();
  res.json((await withCounts([owner]))[0]);
}

export async function deleteOwner(req, res) {
  await oneAtATime(async () => {
    const owner = await findOwner(req.params.id);
    if (await Property.exists({ owner: owner._id })) {
      throw new HttpError(409, 'This owner still has properties, so they can’t be deleted.');
    }
    await owner.deleteOne();
  });
  res.status(204).end();
}
