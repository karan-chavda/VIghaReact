import React, { createContext, useState, useContext, useEffect, useMemo } from 'react';

const AuthContext = createContext(null);
const AUTH_USER_KEY = 'vigha_user';
const AUTH_TOKEN_KEY = 'vigha_token';

const parseSavedUser = () => {
  const savedUser = localStorage.getItem(AUTH_USER_KEY);
  const savedToken = localStorage.getItem(AUTH_TOKEN_KEY);

  if (!savedUser || !savedToken) {
    return { user: null, status: 'unauthenticated' };
  }

  try {
    const parsed = JSON.parse(savedUser);
    if (!parsed || typeof parsed !== 'object' || !parsed.id || !parsed.role) {
      throw new Error('Invalid saved user');
    }
    return { user: parsed, status: 'authenticated' };
  } catch {
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    return { user: null, status: 'unauthenticated' };
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState('initializing');

  useEffect(() => {
    const saved = parseSavedUser();
    setUser(saved.user);
    setAuthStatus(saved.status);
  }, []);

  const login = (userData, token) => {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    setUser(userData);
    setAuthStatus('authenticated');
  };

  const logout = () => {
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUser(null);
    setAuthStatus('unauthenticated');
  };

  const loading = authStatus === 'initializing';
  const isLoggedIn = authStatus === 'authenticated' && !!user;
  const isAdmin = user?.role === 'admin';
  const isBroker = user?.role === 'broker';
  const isBuyer = user?.role === 'buyer';

  const value = useMemo(() => ({
    user,
    login,
    logout,
    authStatus,
    isLoggedIn,
    isAdmin,
    isBroker,
    isBuyer,
    loading
  }), [user, authStatus, isLoggedIn, isAdmin, isBroker, isBuyer, loading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;

