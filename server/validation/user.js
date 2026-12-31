import { z } from 'zod';
import { MAX_PASSWORD_BYTES, MIN_PASSWORD, ROLES } from '../config/constants.js';
import { required } from './parse.js';

export const password = z
  .string({ error: `Use at least ${MIN_PASSWORD} characters.` })
  .min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`)
  .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, 'That password is too long. Use a shorter one.');

export const newUser = z.object({
  username: required(40, 'Enter a username.').refine((value) => !value.includes('@'), 'Usernames can’t contain @.'),
  email: z.string({ error: 'Enter a valid email.' }).trim().max(254).pipe(z.email('Enter a valid email.')),
  role: z.enum(ROLES, 'Choose a role.'),
  password,
  isActive: z.boolean().default(true),
});

export const credentials = z.object({
  login: required(254, 'Enter your username or email.'),
  password: z.string({ error: 'Enter your password.' }).min(1, 'Enter your password.').max(200),
});

export const passwordChange = z.object({
  currentPassword: z.string({ error: 'Enter your current password.' }).min(1, 'Enter your current password.').max(200),
  newPassword: password,
});

// Editing: only the fields sent are changed. An empty password keeps the old one.
export const userChanges = newUser.partial().extend({
  password: z.preprocess((value) => value || undefined, password.optional()),
  isActive: z.boolean().optional(),
});
