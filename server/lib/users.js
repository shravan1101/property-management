import bcrypt from 'bcrypt';
import { CHECK_FIELDS, HttpError } from '../middleware/errors.js';
import { IGNORE_CASE, User } from '../models/User.js';
import { parse } from '../validation/parse.js';
import { newUser } from '../validation/user.js';

export const hashPassword = (password) => bcrypt.hash(password, 12);

export async function assertNotTaken({ username, email }, exceptId) {
  const fields = {};
  for (const [key, value] of Object.entries({ username, email })) {
    const found = await User.exists({ [key]: value, _id: { $ne: exceptId ?? null } }).collation(IGNORE_CASE);
    if (found) fields[key] = `That ${key} is already used.`;
  }
  if (Object.keys(fields).length) throw new HttpError(400, CHECK_FIELDS, fields);
}

export async function createUser(input) {
  const data = parse(newUser, input);
  await assertNotTaken(data);
  return User.create({ ...data, password: await hashPassword(data.password) });
}
