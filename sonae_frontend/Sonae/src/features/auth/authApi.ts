import { apiRequest } from '@/services/api/client';

type AuthUser = { name?: string; email?: string };

type AuthResponse = {
  message: string;
  token?: string;
  user?: AuthUser;
};

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await apiRequest<{ user?: AuthUser }>('/api/auth/me');
  return response.user ?? null;
}

export function loginRequest(email: string, password: string) {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
}

export function registerRequest(name: string, email: string, password: string) {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    auth: false,
    body: { name, email, password },
  });
}
