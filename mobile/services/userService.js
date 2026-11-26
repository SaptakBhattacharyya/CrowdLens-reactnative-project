import { apiRequest } from './api';

export async function fetchUserProfile() {
  const data = await apiRequest('/users/profile', { requiresAuth: true });
  return data.user;
}

export async function updateUserProfile(payload) {
  const data = await apiRequest('/users/profile', {
    method: 'PUT',
    requiresAuth: true,
    body: payload,
  });
  return data.user;
}
