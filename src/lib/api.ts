export const getAdminToken = () => localStorage.getItem('adminToken');

export const authHeaders = (): Record<string, string> => {
  const token = getAdminToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

type RequestOptions = {
  auth?: boolean;
  body?: unknown;
};

async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.auth) Object.assign(headers, authHeaders());
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(path, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
    } catch {
      // response had no JSON body
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const apiGet = <T>(path: string, options: { auth?: boolean } = {}) =>
  request<T>('GET', path, options);

export const apiPost = <T>(path: string, body?: unknown, options: { auth?: boolean } = {}) =>
  request<T>('POST', path, { ...options, body });

export const apiPut = <T>(path: string, body?: unknown, options: { auth?: boolean } = {}) =>
  request<T>('PUT', path, { ...options, body });

export const apiDelete = <T>(path: string, options: { auth?: boolean } = {}) =>
  request<T>('DELETE', path, options);

/** Fetches a collection, returning an empty list when the request fails. */
export async function apiList<T>(path: string, options: { auth?: boolean } = {}): Promise<T[]> {
  try {
    return await apiGet<T[]>(path, options);
  } catch (error) {
    console.error(`Failed to load ${path}:`, error);
    return [];
  }
}
