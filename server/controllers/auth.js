import bcrypt from 'bcrypt';
import { hashPassword } from '../lib/users.js';
import { endSession, startSession } from '../middleware/auth.js';
import { CHECK_FIELDS, HttpError } from '../middleware/errors.js';
import { IGNORE_CASE, User } from '../models/User.js';
import { parse } from '../validation/parse.js';
import { credentials, passwordChange } from '../validation/user.js';

// Compared against when there is no such user, so both cases take as long.
const NO_USER_HASH = bcrypt.hashSync('no-such-user', 12);

export function authController(config) {
  return {
    async login(req, res) {
      const { login, password } = parse(credentials, req.body);
      const user = await User.findOne({ [login.includes('@') ? 'email' : 'username']: login })
        .collation(IGNORE_CASE)
        .select('+password');
      const matches = await bcrypt.compare(password, user?.password ?? NO_USER_HASH);
      if (!matches || !user?.isActive) throw new HttpError(401, 'Username or password is incorrect.');
      startSession(res, config, user);
      res.json({ user: user.toPublic() });
    },

    logout(req, res) {
      endSession(res);
      res.status(204).end();
    },

    me(req, res) {
      res.json({ user: req.user.toPublic() });
    },

    async changePassword(req, res) {
      const { currentPassword, newPassword } = parse(passwordChange, req.body);
      const user = await User.findById(req.user.id).select('+password');
      if (!(await bcrypt.compare(currentPassword, user.password))) {
        throw new HttpError(400, CHECK_FIELDS, { currentPassword: 'That isn’t your current password.' });
      }
      user.password = await hashPassword(newPassword);
      user.tokenVersion += 1; // signs out other devices
      await user.save();
      startSession(res, config, user);
      res.status(204).end();
    },
  };
}
