
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function apiClient(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;

  const token = typeof window !== 'undefined' ? localStorage.getItem('codepulse_token') : null;

  const defaultHeaders = {
    'Content-Type': 'application/json',
    'X-CodePulse-Client': 'web',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    credentials: 'include', 
  };

  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }

  try {
    const response = await fetch(url, config);

    if (response.status === 204) {
      return null;
    }

    if (options.responseType === 'blob') {
      const blob = await response.blob();
      if (!response.ok) {
        throw new ApiError(`Request failed with status ${response.status}`, response.status);
      }
      return { data: blob };
    }

    const contentType = response.headers.get('content-type') || '';
    let data;
    if (contentType.includes('text/csv')) {
      data = await response.text();
    } else {
      data = await response.json().catch(() => null);
    }

    if (!response.ok) {
      const errorMessage = data?.error || data?.message || `Request failed with status ${response.status}`;

      if (response.status === 401) {
        localStorage.removeItem('codepulse_demo_mode');
        if (!endpoint.includes('/api/auth/')) {
          localStorage.removeItem('codepulse_token');
          if (!endpoint.includes('/api/auth/me')) {
            window.dispatchEvent(new CustomEvent('codepulse:session-expired'));
          }
        }
      }

      throw new ApiError(errorMessage, response.status, data?.details);
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw new ApiError(
      'Unable to connect to CodePulse backend server. Please check your network or backend status.',
      0
    );
  }
}

export const api = {
  get: async (endpoint, options = {}) => {
    const ep = endpoint.startsWith('/api') ? endpoint : `/api${endpoint}`;
    return apiClient(ep, { method: 'GET', ...options });
  },
  post: async (endpoint, body, options = {}) => {
    const ep = endpoint.startsWith('/api') ? endpoint : `/api${endpoint}`;
    return apiClient(ep, { method: 'POST', body, ...options });
  },
  put: async (endpoint, body, options = {}) => {
    const ep = endpoint.startsWith('/api') ? endpoint : `/api${endpoint}`;
    return apiClient(ep, { method: 'PUT', body, ...options });
  },
  delete: async (endpoint, options = {}) => {
    const ep = endpoint.startsWith('/api') ? endpoint : `/api${endpoint}`;
    return apiClient(ep, { method: 'DELETE', ...options });
  },
};
