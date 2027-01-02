import { z } from 'zod';
import { MAX_CUSTOM } from '../config/constants.js';
import { required, text } from './parse.js';

// One of the usual choices or a custom one. "Custom" is the menu entry that
// opens the box, so it isn't accepted as a choice itself.
const choice = (missing, custom) => required(MAX_CUSTOM, missing).refine((value) => value.toLowerCase() !== 'custom', custom);
const optional = (max) => text(max).default('');
const amount = z.number('Enter a number.').min(0, 'Enter a number, 0 or more.').max(1e9, 'That number is too big.').nullable().default(null);

export const property = z.object({
  propertyName: required(160, 'Enter a name.'),
  propertyType: choice('Choose a type.', 'Enter the type.'),
  status: choice('Choose a status.', 'Enter the status.'),
  ownerId: z.string({ error: 'Choose an owner.' }).regex(/^[a-f0-9]{24}$/i, 'Choose an owner.'),
  location: z.object({ city: required(80, 'Enter the city.'), area: optional(80) }).prefault({}),
  address: required(500, 'Enter the complete address.'),
  price: z.number('Enter a price.').min(0, 'Enter a price, 0 or more.').max(1e12, 'That number is too big.').nullable().default(null),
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
