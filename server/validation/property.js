import { z } from 'zod';
import { MAX_TYPE, STATUSES } from '../config/constants.js';
import { required, text } from './parse.js';

const optional = (max) => text(max).default('');
const amount = z.number('Enter a number.').min(0, 'Enter a number, 0 or more.').max(1e9, 'That number is too big.').nullable().default(null);

export const property = z.object({
  propertyName: required(160, 'Enter a name.'),
  // "Custom" is the menu entry that opens the box, not a type.
  propertyType: required(MAX_TYPE, 'Choose a type.').refine((type) => type.toLowerCase() !== 'custom', 'Enter the type.'),
  status: z.enum(STATUSES, 'Choose a status.'),
  ownerId: z.string({ error: 'Choose an owner.' }).regex(/^[a-f0-9]{24}$/i, 'Choose an owner.'),
  location: z.object({ city: required(80, 'Enter the city.'), area: optional(80) }).prefault({}),
  address: required(500, 'Enter the complete address.'),
  description: optional(5000),
  specifications: z
    .object({
      size: amount,
      sizeUnit: optional(20),
      bedrooms: amount,
      bathrooms: amount,
      floors: amount,
      parking: amount,
      yearBuilt: amount,
      extra: z.array(z.object({ label: required(60, 'Enter a label.'), value: required(200, 'Enter a value.') })).max(30).default([]),
    })
    .prefault({}),
});
