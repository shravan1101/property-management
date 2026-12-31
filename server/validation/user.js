import { z } from 'zod';
import { MAX_PASSWORD_BYTES, MIN_PASSWORD, ROLES } from '../config/constants.js';
import { required } from './parse.js';

export const password = z
  .string({ error: `Use at least ${MIN_PASSWORD} characters.` })
  .min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`)
  .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, 'That password is too long. Use a shorter one.');

export const newUser = z.object({
  username: required(40, 'Enter a username.'),
  email: z.string({ error: 'Enter a valid email.' }).trim().max(254).pipe(z.email('Enter a valid email.')),
  role: z.enum(ROLES, 'Choose a role.'),
  password,
  isActive: z.boolean().default(true),
});
