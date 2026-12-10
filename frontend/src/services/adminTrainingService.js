import { api } from './api.js';

export const adminTrainingService = {
  list: filters => api(`admin/trainings?${new URLSearchParams(filters)}`, undefined, 'GET'),
  detail: id => api(`admin/trainings/${encodeURIComponent(id)}`, undefined, 'GET'),
};
