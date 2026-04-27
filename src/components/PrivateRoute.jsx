// ============================================
// components/PrivateRoute.jsx — Role-based route guard
// ============================================
// Wrap a route element to enforce login + role checks.
//   <PrivateRoute>                            // any logged-in role
//   <PrivateRoute roles={['admin']}>          // admin only
//   <PrivateRoute roles={['broker','admin']}> // broker or admin

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PrivateRoute = ({ children, roles }) => {
  const { user, isLoggedIn, authStatus } = useAuth();

  // Wait for auth bootstrap so we don't redirect on initial render
  if (authStatus === 'initializing') return null;

  if (authStatus === 'unauthenticated' || !isLoggedIn) {
    return <Navigate to="/auth" replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default PrivateRoute;

