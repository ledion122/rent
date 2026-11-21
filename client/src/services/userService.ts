import api from './api';

export const userService = {
  updateProfile: (data: { firstName?: string; lastName?: string; phone?: string; profilePhoto?: string }) =>
    api.put('/users/profile', data),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/users/password', { currentPassword, newPassword }),
  uploadDriverLicense: (data: { frontImage?: string; backImage?: string }) => api.post('/users/driver-license', data),
  deleteAccount: () => api.delete('/users/account'),
};
