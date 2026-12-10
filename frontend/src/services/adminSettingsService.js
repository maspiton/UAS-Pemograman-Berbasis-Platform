import { api } from './api.js';

export const adminSettingsService = {
  get: () => api('admin/settings', null, 'GET'),
  savePreferences: values => api('admin/settings/preferences', values, 'PUT'),
  changePassword: values => api('admin/settings/password', values, 'PUT'),
};
