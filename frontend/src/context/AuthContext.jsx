import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import '../lib/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isInitializing, setIsInitializing] = useState(true);

    const logout = () => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        setUser(null);
    };

    useEffect(() => {
        const onLogout = () => setUser(null);
        window.addEventListener('auth:logout', onLogout);

        const restoreSession = async () => {
            if (!localStorage.getItem('auth_token')) {
                setIsInitializing(false);
                return;
            }

            try {
                const { data } = await axios.get('/api/auth/me');
                localStorage.setItem('auth_user', JSON.stringify(data.user));
                setUser(data.user);
            } catch {
                localStorage.removeItem('auth_token');
                localStorage.removeItem('auth_user');
            } finally {
                setIsInitializing(false);
            }
        };

        restoreSession();
        return () => window.removeEventListener('auth:logout', onLogout);
    }, []);

    const login = async (username, password) => {
        const { data } = await axios.post('/api/auth/login', { username, password });
        localStorage.setItem('auth_token', data.token);
        localStorage.setItem('auth_user', JSON.stringify(data.user));
        setUser(data.user);
        return data.user;
    };

    return <AuthContext.Provider value={{ user, isInitializing, login, logout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
