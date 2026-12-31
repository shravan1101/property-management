import { oneAtATime } from '../lib/lock.js';
import { isId } from '../lib/query.js';
import { assertNotTaken, createUser, hashPassword } from '../lib/users.js';
import { startSession } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { User } from '../models/User.js';
import { parse } from '../validation/parse.js';
import { userChanges } from '../validation/user.js';

async function findUser(id) {
  const user = isId(id) && (await User.findById(id));
  if (!user) throw new HttpError(404, 'User not found.');
  return user;
}

// "next" is the user after the change, or nothing when deleting.
async function keepOneAdmin(target, next) {
  if (next && next.role === 'admin' && next.isActive) return;
  if (!(await User.exists({ _id: { $ne: target._id }, role: 'admin', isActive: true }))) {
    throw new HttpError(409, 'This is the last active admin, so it can’t be removed or changed.');
  }
}

export function userController(config) {
  return {
    async list(req, res) {
      const users = await User.find().sort({ createdAt: 1, _id: 1 });
      res.json({ items: users.map((u) => u.toPublic()) });
    },

    async create(req, res) {
      const user = await oneAtATime(() => createUser(req.body));
      res.status(201).json(user.toPublic());
    },

    async update(req, res) {
      const user = await oneAtATime(async () => {
        const target = await findUser(req.params.id);
        const { password, ...changes } = parse(userChanges, req.body);
        const next = { username: target.username, email: target.email, role: target.role, isActive: target.isActive, ...changes };
        await assertNotTaken(next, target._id);
        await keepOneAdmin(target, next);

        const signOut = Boolean(password) || (target.isActive && !next.isActive);
        target.set(changes);
        if (password) target.password = await hashPassword(password);
        if (signOut) target.tokenVersion += 1;
        await target.save();
        // Changing your own password here keeps this device signed in.
        if (signOut && target.id === req.user.id && target.isActive) startSession(res, config, target);
        return target;
      });
      res.json(user.toPublic());
    },

    async remove(req, res) {
      await oneAtATime(async () => {
        const target = await findUser(req.params.id);
        await keepOneAdmin(target);
        await target.deleteOne();
      });
      res.status(204).end();
    },
  };
}
