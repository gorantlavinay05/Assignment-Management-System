const DEFAULT_API_URL = 'http://localhost:5000/api';

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

export class ApiError extends Error {
  constructor(message, status = 500, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export const getApiBaseUrl = () => {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL
      ? import.meta.env.VITE_API_URL
      : DEFAULT_API_URL;
  return configured.replace(/\/+$/, '');
};

export const request = async (path, options = {}) => {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  const { headers: customHeaders, body, ...restOptions } = options;

  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  };

  let formattedBody = body;
  if (body !== undefined && body !== null && !(body instanceof FormData)) {
    if (typeof body !== 'string') {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      formattedBody = JSON.stringify(body);
    }
  }

  let response;
  try {
    response = await fetch(url, {
      ...restOptions,
      headers,
      body: formattedBody,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(
      'Unable to reach the server. Please check your connection.',
      0,
      null
    );
  }

  const contentType = response.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    const text = await response.text().catch(() => '');
    data = text ? { message: text } : null;
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      unauthorizedHandler &&
      !normalizedPath.startsWith('/auth/login') &&
      !normalizedPath.startsWith('/auth/register') &&
      !normalizedPath.startsWith('/auth/me')
    ) {
      unauthorizedHandler();
    }
    const message =
      data?.message || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, data);
  }

  return data;
};

export const apiClient = {
  get: (path, options = {}) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) =>
    request(path, { ...options, method: 'POST', body }),
  patch: (path, body, options = {}) =>
    request(path, { ...options, method: 'PATCH', body }),
  put: (path, body, options = {}) =>
    request(path, { ...options, method: 'PUT', body }),
  delete: (path, options = {}) =>
    request(path, { ...options, method: 'DELETE' }),
};
