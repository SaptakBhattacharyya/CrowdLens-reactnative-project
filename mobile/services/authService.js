import { apiRequest, clearAuthToken, getAuthToken, saveAuthToken } from './api';

export async function registerUser({ name, email, password, confirmPassword }) {
  const data = await apiRequest('/auth/register', {
    method: 'POST',
    body: { name, email, password, confirmPassword },
  });
  await saveAuthToken(data.token);
  return data;
}

export async function loginUser({ email, password }) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  await saveAuthToken(data.token);
  return data;
}

export async function fetchCurrentUser() {
  const token = await getAuthToken();
  if (!token) return null;
  const data = await apiRequest('/auth/me', { token, requiresAuth: true });
  return { token, user: data.user };
}

export async function logoutUser() {
  await clearAuthToken();
}
