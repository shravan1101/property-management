import { z } from 'zod';
import { required, text } from './parse.js';

const optional = (max) => text(max).default('');

export const owner = z.object({
  ownerName: required(120, 'Enter a name.'),
  phone: required(40, 'Enter a phone number.'),
  email: optional(254).refine((value) => !value || z.email().safeParse(value).success, 'Enter a valid email, or leave it empty.'),
  address: optional(500),
  notes: optional(2000),
});
