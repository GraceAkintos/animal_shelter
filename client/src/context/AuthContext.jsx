/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/context/AuthContext.jsx
 * Keeps track of who is logged in and shares it with every page (#1).
 */
import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { id, name, email, role }, or null for visitors
  const [loading, setLoading] = useState(true); // true until we know whether someone is logged in

  // On page load, ask the server if the login cookie is still valid (so refreshing keeps you logged in)
  useEffect(() => {
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  // If any request comes back 401 forget the user
  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) setUser(null);
        return Promise.reject(error);
      }
    );
    return () => api.interceptors.response.eject(interceptor);
  }, []);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    setUser(res.data.user);
    return res.data.user;
  }

  async function register(data) {
    const res = await api.post('/auth/register', data);
    setUser(res.data.user); // the server logs new users in right away
    return res.data.user;
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null); // log out on screen even if the server call failed
    }
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Any component can call
export function useAuth() {
  return useContext(AuthContext);
}