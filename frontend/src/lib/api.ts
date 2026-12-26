// Same-origin by default so the entire fullstack app (Frontend + API + MCP) deploys cleanly on Vercel
export const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

// Strictly in-memory admin token: never persisted to localStorage/sessionStorage,
// so reloading or re-entering /admin always requires fresh authentication.
let memoryAdminToken: string | null = null;

export function setAdminToken(token: string | null) {
  memoryAdminToken = token;
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem('velvet_admin_token');
    window.sessionStorage.removeItem('velvet_admin_token');
  }
}

export function clearAdminToken() {
  setAdminToken(null);
}

export function getAdminToken(): string | null {
  return memoryAdminToken;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = memoryAdminToken;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Ошибка запроса (${res.status})`);
  }
  return data as T;
}
