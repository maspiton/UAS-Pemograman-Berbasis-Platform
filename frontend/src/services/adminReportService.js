import { api } from './api.js';

export const adminReportService = {
  list: filters => api(`admin/reports?${new URLSearchParams(filters)}`, undefined, 'GET'),
  all: filters => api(`admin/reports/all?${new URLSearchParams(filters)}`, undefined, 'GET'),
};
