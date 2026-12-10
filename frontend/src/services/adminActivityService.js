import { api } from './api.js';

export const adminActivityService = {
  list: filters => api(`admin/activity?${new URLSearchParams(filters)}`, undefined, 'GET'),
  detail: id => api(`admin/activity/${id}`, undefined, 'GET'),
  remove: id => api(`admin/activity/${encodeURIComponent(id)}`, {}, 'DELETE'),
};
