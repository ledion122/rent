import api from './api';

export interface CreateBookingInput {
  vehicle: string;
  startDate: string;
  endDate: string;
  insurance?: boolean;
  paymentMethod?: 'cash' | 'card';
  message?: string;
  pickupLocation?: string;
  returnLocation?: string;
  driverInfo?: { phone?: string; licenseNumber?: string };
}

export const bookingService = {
  create: (data: CreateBookingInput) => api.post('/bookings', data),
  getAll: (params?: Record<string, unknown>) => api.get('/bookings', { params }),
  getMine: () => api.get('/bookings'),
  getAsOwner: () => api.get('/bookings', { params: { asOwner: true } }),
  getById: (id: string) => api.get(`/bookings/${id}`),
  getQuote: (params: { vehicle: string; startDate: string; endDate: string; insurance?: boolean }) =>
    api.get('/bookings/quote', { params }),
  cancel: (id: string, reason?: string) => api.put(`/bookings/${id}/cancel`, { reason }),
  confirm: (id: string) => api.put(`/bookings/${id}/confirm`),
  startRental: (id: string) => api.put(`/bookings/${id}/start-rental`),
  complete: (id: string, markPaid = false) => api.put(`/bookings/${id}/complete`, { markPaid }),
  getVehicleBookings: (vehicleId: string) => api.get(`/bookings/vehicle/${vehicleId}`),
  updatePaymentMethod: (id: string, paymentMethod: 'cash' | 'card') =>
    api.put(`/bookings/${id}/payment-method`, { paymentMethod }),
  markAsPaid: (id: string) => api.put(`/bookings/${id}/mark-paid`),
};
