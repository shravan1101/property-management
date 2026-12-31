import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { HttpError } from './errors.js';

// 5 wrong passwords for one username from one device means a 15 minute wait.
export const loginLimit = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (req, res) => res.statusCode !== 401,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.login ?? '').trim().toLowerCase().slice(0, 254)}`,
    handler: () => {
      throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');
    },
  });
