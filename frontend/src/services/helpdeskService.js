import api from './api';

export const ticketService = {
  list: (params) => api.get('/tickets', { params }),
  get: (id) => api.get(`/tickets/${id}`),
  create: (formData) =>
    api.post('/tickets', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, payload) => api.put(`/tickets/${id}`, payload),
  assign: (id, assignedTo) => api.patch(`/tickets/${id}/assign`, { assignedTo }),
  updateStatus: (id, payload) => api.patch(`/tickets/${id}/status`, payload),
  remove: (id) => api.delete(`/tickets/${id}`),
  addComment: (id, message) => api.post(`/tickets/${id}/comments`, { message }),
};

export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
  getReports: (params) => api.get('/dashboard/reports', { params }),
};

export const userService = {
  list: (params) => api.get('/users', { params }),
  getTechnicians: () => api.get('/users/technicians'),
  getTickets: (id) => api.get(`/users/${id}/tickets`),
  create: (payload) => api.post('/users', payload),
  update: (id, payload) => api.put(`/users/${id}`, payload),
  remove: (id) => api.delete(`/users/${id}`),
};

export const knowledgeService = {
  list: (params) => api.get('/knowledge', { params }),
  create: (formData) =>
    api.post('/knowledge', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, payload) =>
    api.put(`/knowledge/${id}`, payload, {
      headers:
        payload instanceof FormData
          ? { 'Content-Type': 'multipart/form-data' }
          : { 'Content-Type': 'application/json' },
    }),
  togglePublish: (id) => api.patch(`/knowledge/${id}/publish`),
  remove: (id) => api.delete(`/knowledge/${id}`),
};

export const notificationService = {
  list: () => api.get('/notifications'),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const aiService = {
  getStatus: () => api.get('/ai/status'),
  chat: (question) => api.post('/ai/chat', { question }),
};

export const systemService = {
  getHealth: () => api.get('/health'),
};
