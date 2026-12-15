import { request } from './request.js';
export const getCourses = () => request('/api/courses');
export const getCourse = (id) => request(`/api/courses/${encodeURIComponent(id)}`);
export const createCourse = (course) => request('/api/courses', { method: 'POST', body: JSON.stringify(course) });
export const deleteCourse = (id) => request(`/api/courses/${encodeURIComponent(id)}`, { method: 'DELETE' });
