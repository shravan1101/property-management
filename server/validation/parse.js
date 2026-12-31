import { z } from 'zod';
import { CHECK_FIELDS, HttpError } from '../middleware/errors.js';

export const text = (max) => z.string().trim().max(max, `Use at most ${max} characters.`);
export const required = (max, message) => z.string({ error: message }).trim().min(1, message).max(max, `Use at most ${max} characters.`);

// Field errors are named after the last part of the path: location.city -> city.
export function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  const fields = {};
  for (const issue of result.error.issues) {
    const key = issue.path.findLast((part) => typeof part === 'string') ?? 'form';
    fields[key] ??= issue.message;
  }
  throw new HttpError(400, CHECK_FIELDS, fields);
}
