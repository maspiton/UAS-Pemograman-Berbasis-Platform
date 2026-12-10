import { api } from './api.js';

export const authApi = (path, body, method = 'POST') => api(`auth/${path}`, body, method);
