import api from './api';

export const vehicleService = {
  getAll: (params?: Record<string, unknown>) => api.get('/vehicles', { params }),
  getMine: () => api.get('/vehicles/mine'),
  getNearby: (lat: number, lng: number, maxDistance?: number) =>
    api.get('/vehicles/nearby', { params: { lat, lng, maxDistance } }),
  getById: (id: string) => api.get(`/vehicles/${id}`),
  create: (data: Record<string, unknown>) => api.post('/vehicles', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/vehicles/${id}`, data),
  delete: (id: string) => api.delete(`/vehicles/${id}`),
  toggleAvailability: (id: string) => api.put(`/vehicles/${id}/availability`),
};
