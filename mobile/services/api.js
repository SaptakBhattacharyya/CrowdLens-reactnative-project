import * as SecureStore from 'expo-secure-store';
import { API_CONFIG } from '../constants/config';

const TOKEN_STORAGE_KEY = 'crowdlens_jwt_token';

export async function saveAuthToken(token) {
  if (token) await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
}

export async function getAuthToken() {
  return SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
}

export async function clearAuthToken() {
  await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
}

// Central API request helper with timeout, JSON parsing, and Bearer token attachment.
export async function apiRequest(endpoint, { method = 'GET', body, token, requiresAuth = false } = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.timeoutMs);

  try {
    const authToken = token || (await getAuthToken());
    if (requiresAuth && !authToken) {
      throw new Error('Authentication required. Please sign in.');
    }

    const headers = { 'Content-Type': 'application/json' };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    const response = await fetch(`${API_CONFIG.baseUrl}${endpoint}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }

    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. Check your server connection.');
    }
    if (err.message === 'Network request failed') {
      throw new Error(`Cannot reach CrowdLens server at ${API_CONFIG.baseUrl}`);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
