// The only way pages reach the server.
import { ApiError } from './errors.js';

export { ApiError } from './errors.js';
export { MAX_CUSTOM, STATUSES, TYPES } from './constants.js';
export { formatPrice, priceOf, tidyPrice } from './price.js';

let onSignedOut = () => {};
export function setSignedOutHandler(handler) {
  onSignedOut = handler;
}

// The server sets this cookie at login and expects it back with every change.
const csrfToken = () => document.cookie.match(/(?:^|; )csrf=([^;]*)/)?.[1] ?? '';

// Answers that aren't JSON don't come from our server (it is off, for example).
// They become errors without a status, which the pages show as "can't reach".
function readAnswer(status, text, path) {
  if (status === 204) return null;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('The server did not answer.');
  }
  if (status >= 200 && status < 300) return data;
  if (status === 401 && !path.startsWith('/auth/')) onSignedOut();
  throw new ApiError(status, data.message, data.fields);
}

async function request(method, path, { query = {}, body } = {}) {
  const search = new URLSearchParams(Object.entries(query).filter(([, value]) => value !== undefined && value !== null && value !== ''));
  const headers = {};
  if (method !== 'GET') headers['X-CSRF-Token'] = csrfToken();
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`/api${path}${search.size ? `?${search}` : ''}`, { method, headers, body: body && JSON.stringify(body) });
  return readAnswer(res.status, await res.text(), path);
}

// fetch can't report upload progress, so files go with XMLHttpRequest.
function sendFile(method, path, field, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, `/api${path}`);
    xhr.setRequestHeader('X-CSRF-Token', csrfToken());
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress?.(event.loaded / event.total);
    xhr.onerror = () => reject(new Error('The upload was interrupted.'));
    xhr.onload = () => {
      try {
        resolve(readAnswer(xhr.status, xhr.responseText, path));
      } catch (error) {
        reject(error);
      }
    };
    const form = new FormData();
    form.append(field, file);
    xhr.send(form);
  });
}

const id = encodeURIComponent;

export const api = {
  login: (login, password) => request('POST', '/auth/login', { body: { login, password } }),
  // An expired session is already logged out.
  logout: () => request('POST', '/auth/logout').catch((error) => {
    if (error.status !== 401) throw error;
  }),
  me: () => request('GET', '/auth/me'),
  changePassword: (body) => request('PUT', '/auth/password', { body }),

  dashboard: () => request('GET', '/dashboard'),

  properties: (query) => request('GET', '/properties', { query }),
  propertyFilters: () => request('GET', '/properties/filters'),
  property: (propertyId) => request('GET', `/properties/${id(propertyId)}`),
  createProperty: (body) => request('POST', '/properties', { body }),
  updateProperty: (propertyId, body) => request('PUT', `/properties/${id(propertyId)}`, { body }),
  deleteProperty: (propertyId) => request('DELETE', `/properties/${id(propertyId)}`),

  // One file at a time, so each can show its own progress.
  uploadMedia: (propertyId, file, { replaces, onProgress } = {}) => {
    const base = `/properties/${id(propertyId)}/media`;
    return replaces
      ? sendFile('PUT', `${base}/${id(replaces)}`, 'file', file, onProgress)
      : sendFile('POST', base, 'files', file, onProgress);
  },
  deleteMedia: (propertyId, mediaId) => request('DELETE', `/properties/${id(propertyId)}/media/${id(mediaId)}`),
  setCover: (propertyId, mediaId) => request('PUT', `/properties/${id(propertyId)}/cover`, { body: { mediaId } }),

  owners: (query) => request('GET', '/owners', { query }),
  owner: (ownerId) => request('GET', `/owners/${id(ownerId)}`),
  createOwner: (body) => request('POST', '/owners', { body }),
  updateOwner: (ownerId, body) => request('PUT', `/owners/${id(ownerId)}`, { body }),
  deleteOwner: (ownerId) => request('DELETE', `/owners/${id(ownerId)}`),

  users: () => request('GET', '/users'),
  createUser: (body) => request('POST', '/users', { body }),
  updateUser: (userId, body) => request('PUT', `/users/${id(userId)}`, { body }),
  deleteUser: (userId) => request('DELETE', `/users/${id(userId)}`),
};
