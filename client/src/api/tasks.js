import { request } from './request.js';
export const getTasks = (params = {}) => request(`/api/tasks?${new URLSearchParams(params)}`);
export const createTask = (task) => request('/api/tasks', { method: 'POST', body: JSON.stringify(task) });
export const updateTask = (id, updates) => request(`/api/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(updates) });
export const deleteTask = (id) => request(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
