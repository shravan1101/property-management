// Sign-in is a JWT in an httpOnly cookie. Changes also need the CSRF token:
// the page reads it from the "csrf" cookie and sends it back in a header,
// which another website can't do.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { HttpError } from './errors.js';

export const SESSION_COOKIE = 'session';
export const CSRF_COOKIE = 'csrf';
export const CSRF_HEADER = 'x-csrf-token';

// Not "secure": the app runs over plain HTTP on the local network.
const cookie = { sameSite: 'strict', path: '/' };

export function startSession(res, config, user) {
  const csrf = randomBytes(24).toString('hex');
  const seconds = Math.round(config.sessionHours * 3600);
  const token = jwt.sign({ ver: user.tokenVersion, csrf }, config.jwtSecret, { subject: user.id, expiresIn: seconds });
  res.cookie(SESSION_COOKIE, token, { ...cookie, httpOnly: true, maxAge: seconds * 1000 });
  res.cookie(CSRF_COOKIE, csrf, { ...cookie, maxAge: seconds * 1000 });
}

export function endSession(res) {
  res.clearCookie(SESSION_COOKIE, { ...cookie, httpOnly: true });
  res.clearCookie(CSRF_COOKIE, cookie);
}

const sameText = (a, b) => {
  const [x, y] = [Buffer.from(String(a)), Buffer.from(String(b))];
  return x.length === y.length && timingSafeEqual(x, y);
};

export function requireUser(config) {
  return async (req, res, next) => {
    const signedOut = () => new HttpError(401, 'Please log in.');
    let session;
    try {
      session = jwt.verify(req.cookies?.[SESSION_COOKIE] ?? '', config.jwtSecret, { algorithms: ['HS256'] });
    } catch {
      throw signedOut();
    }
    // Read every time, so deactivating or demoting someone applies at once.
    const user = await User.findById(session.sub);
    if (!user?.isActive || user.tokenVersion !== session.ver) throw signedOut();

    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !sameText(req.get(CSRF_HEADER) ?? '', session.csrf)) {
      throw new HttpError(403, 'Your session needs refreshing. Reload the page and try again.');
    }
    req.user = user;
    next();
  };
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') throw new HttpError(403, 'Only admins can do that.');
  next();
}
