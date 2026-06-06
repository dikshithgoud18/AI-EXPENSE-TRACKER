import axios from 'axios';

const api = axios.create();

const getStoredToken = () => {
  try {
    const storedUser = localStorage.getItem('userContext');
    if (!storedUser) return null;
    const user = JSON.parse(storedUser);
    return user?.token || null;
  } catch {
    localStorage.removeItem('userContext');
    return null;
  }
};

api.interceptors.request.use((config) => {
  const token = getStoredToken();

  // Normalize headers object and attach Authorization in multiple key forms
  config.headers = config.headers || {};
  const hasAuthHeader = Object.keys(config.headers).some((k) => k.toLowerCase() === 'authorization');

  if (token && !hasAuthHeader) {
    const bearer = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    // set both common and standard header keys to be robust across environments
    try {
      config.headers.Authorization = bearer;
    } catch {}
    try {
      config.headers.authorization = bearer;
    } catch {}
    // debug log for troubleshooting auth header attachment
    try {
      console.debug('API request attaching Authorization header for', config.url);
    } catch {}
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
