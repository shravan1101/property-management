// The only way pages reach data. To use the real server, replace mockRequest
// with a fetch to `/api${path}` that throws ApiError; the pages don't change.
import { mockRequest } from './mock.js';

export { ApiError } from './errors.js';
export { STATUSES, TYPES } from './seed.js';

let onSignedOut = () => {};
export function setSignedOutHandler(handler) {
  onSignedOut = handler;
}

async function request(method, path, options) {
  try {
    return await mockRequest(method, path, options);
  } catch (error) {
    if (error.status === 401 && !path.startsWith('/auth/')) onSignedOut();
    throw error;
  }
}

const id = encodeURIComponent;

export const api = {
  login: (login, password) => request('POST', '/auth/login', { body: { login, password } }),
  logout: () => request('POST', '/auth/logout'),
  me: () => request('GET', '/auth/me'),
  changePassword: (body) => request('PUT', '/auth/password', { body }),

  dashboard: () => request('GET', '/dashboard'),

  properties: (query) => request('GET', '/properties', { query }),
  propertyFilters: () => request('GET', '/properties/filters'),
  property: (propertyId) => request('GET', `/properties/${id(propertyId)}`),
  createProperty: (body) => request('POST', '/properties', { body }),
  updateProperty: (propertyId, body) => request('PUT', `/properties/${id(propertyId)}`, { body }),
  deleteProperty: (propertyId) => request('DELETE', `/properties/${id(propertyId)}`),

  addMedia: (propertyId, files) => request('POST', `/properties/${id(propertyId)}/media`, { body: { files } }),
  replaceMedia: (propertyId, mediaId, file) => request('PUT', `/properties/${id(propertyId)}/media/${id(mediaId)}`, { body: { file } }),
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
