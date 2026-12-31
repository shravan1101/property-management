// Query strings can be missing, repeated or nonsense; these accept that.
export const word = (value) => (typeof value === 'string' ? value.trim().slice(0, 200) : '');

export const isId = (value) => /^[a-f0-9]{24}$/i.test(value);

// Matches the text anywhere, whatever the capitals. Symbols are taken literally.
export const contains = (value) => new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

export function pageOf(query, total, size) {
  const limit = Math.min(Math.max(Math.floor(Number(query.limit)) || size, 1), 100);
  const pages = Math.max(Math.ceil(total / limit), 1);
  const page = Math.min(Math.max(Math.floor(Number(query.page)) || 1, 1), pages);
  return { limit, page, pages, skip: (page - 1) * limit };
}
