import { api } from './api.js';

export const adminFavoriteService = {
  list: filters => api(`admin/favorites?${new URLSearchParams(filters)}`, null, 'GET'),
  discover: filters => api(`admin/favorites/discover?${new URLSearchParams(filters)}`, null, 'GET'),
  add: nim => api('admin/favorites', { nim }, 'POST'),
  remove: id => api(`admin/favorites/${encodeURIComponent(id)}`, {}, 'DELETE'),
};
