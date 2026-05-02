import Constants from 'expo-constants';

function getDevHostBaseUrl() {
  const hostUri = Constants.expoConfig?.hostUri?.trim();
  if (!hostUri) return null;

  const host = hostUri.split(':')[0]?.trim();
  if (!host) return null;

  return `http://${host}:3000`;
}

const baseFromConfig =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  getDevHostBaseUrl() ||
  (Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined)?.apiBaseUrl;

const DEFAULT_API_URL = 'http://localhost:3000'; // Fallback if everything else fails

export const API_BASE_URL = String(baseFromConfig || DEFAULT_API_URL).replace(/\/+$/, '');

export function imageUrl(path?: any) {
  if (!path || typeof path !== 'string') return 'https://placehold.co/800x600/e7e5e4/1c1917?text=EquipRent';
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

import { useAuth } from '@/store/useAuth';

type ApiOptions = {
  method?: string;
  body?: unknown;
  token?: string | null;
};

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const token = options.token !== undefined ? options.token : useAuth.getState().token;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
  } catch (error) {
    throw new Error(`Network request failed. Could not reach ${API_BASE_URL}`);
  }

  let json: any;
  try {
    json = await response.json();
  } catch (e) {
    throw new Error(`Server returned an invalid response (Status ${response.status})`);
  }

  if (!response.ok || json.success === false) {
    throw new Error(json.message || `Request failed with status ${response.status}`);
  }
  return json as T;
}
