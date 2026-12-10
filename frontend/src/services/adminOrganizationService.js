import { api } from './api.js';

export const adminOrganizationService = {
  list: (filters) => api(`admin/organizations?${new URLSearchParams(filters)}`, undefined, 'GET'),
  detail: (id) => api(`admin/organizations/${encodeURIComponent(id)}`, undefined, 'GET'),
};
