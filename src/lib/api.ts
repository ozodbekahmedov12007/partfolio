export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly details?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

function messageFromBody(body: unknown, status: number): string {
  if (body && typeof body === 'object' && 'error' in body) {
    const { error } = body as { error: unknown };
    if (typeof error === 'string') return error;
    if (Array.isArray(error)) {
      const issues = error
        .map(issue => (issue && typeof issue === 'object' && 'message' in issue ? String((issue as { message: unknown }).message) : String(issue)))
        .filter(Boolean);
      if (issues.length) return issues.join(', ');
    }
  }
  if (typeof body === 'string' && body.trim() && !body.trim().startsWith('<')) return body;
  return `Request failed with status ${status}`;
}

async function readBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Performs a request and resolves only on a 2xx JSON response. Any transport
 * failure, error status or unparsable payload is raised as an ApiError so that
 * callers cannot mistake a failure for data.
 */
export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (cause) {
    throw new ApiError('Network error: could not reach the server.', 0, cause);
  }

  const body = await readBody(res);

  if (!res.ok) {
    throw new ApiError(messageFromBody(body, res.status), res.status, body);
  }

  return body as T;
}

const TOKEN_KEY = 'adminToken';

export function getAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

/** Requests that need admin auth: a missing token is an error, not an anonymous request. */
export function authHeaders(headers: Record<string, string> = {}): Record<string, string> {
  const token = getAdminToken();
  if (!token) {
    throw new ApiError('You are not signed in. Please log in again.', 401);
  }
  return { ...headers, Authorization: `Bearer ${token}` };
}

export function jsonAuthHeaders(): Record<string, string> {
  return authHeaders({ 'Content-Type': 'application/json' });
}

/** localStorage can hold values written by an older version or another tab. */
export function readJsonStorage<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn(`Discarding invalid localStorage value for "${key}":`, getErrorMessage(error));
    localStorage.removeItem(key);
    return fallback;
  }
}
