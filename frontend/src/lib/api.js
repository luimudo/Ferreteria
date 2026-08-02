import axios from 'axios';

axios.interceptors.request.use((config) => {
    const token = localStorage.getItem('auth_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

axios.interceptors.response.use(
    (response) => response,
    (error) => {
        const mustLogout = error.response?.status === 401 || (error.response?.status === 403 && /negocio está deshabilitado|usuario deshabilitado/i.test(error.response?.data?.error || ''));
        if (mustLogout) {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('auth_user');
            window.dispatchEvent(new Event('auth:logout'));
        }
        return Promise.reject(error);
    }
);
