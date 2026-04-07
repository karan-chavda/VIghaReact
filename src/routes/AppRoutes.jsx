import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import LanguageSelect from '../pages/LanguageSelect';
import RoleSelection from '../pages/RoleSelection';
import Auth from '../pages/Auth';
import Dashboard from '../pages/Dashboard';
import BuyStep1 from '../pages/BuyStep1';
import BuyStep2 from '../pages/BuyStep2';
import BuyStep3 from '../pages/BuyStep3';
import BuyStep4 from '../pages/BuyStep4';
import SellStep1 from '../pages/SellStep1';
import SellStep2 from '../pages/SellStep2';
import SellStep3 from '../pages/SellStep3';
import SellStep4 from '../pages/SellStep4';
import Matches from '../pages/Matches';
import Profile from '../pages/Profile';
import Settings from '../pages/Settings';
import MyProperties from '../pages/MyProperties';
import AdminPanel from '../pages/AdminPanel';
import PropertyDetail from '../pages/PropertyDetail';
import PrivateRoute from '../components/PrivateRoute';

// Redirect unknown routes to dashboard (if logged in) or language select (if not)
const CatchAll = () => {
  const { isLoggedIn } = useAuth();
  return <Navigate to={isLoggedIn ? '/dashboard' : '/'} replace />;
};

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LanguageSelect />} />
      <Route path="/role-selection" element={<RoleSelection />} />
      <Route path="/auth" element={<Auth />} />

      {/* Any logged-in role */}
      <Route path="/dashboard"     element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/profile"       element={<PrivateRoute><Profile /></PrivateRoute>} />
      <Route path="/settings"      element={<PrivateRoute><Settings /></PrivateRoute>} />
      <Route path="/matches"       element={<PrivateRoute><Matches /></PrivateRoute>} />
      <Route path="/my-properties" element={<PrivateRoute><MyProperties /></PrivateRoute>} />
      <Route path="/property/:id"  element={<PrivateRoute><PropertyDetail /></PrivateRoute>} />
      <Route path="/buy-step-1"    element={<PrivateRoute><BuyStep1 /></PrivateRoute>} />
      <Route path="/buy-step-2"    element={<PrivateRoute><BuyStep2 /></PrivateRoute>} />
      <Route path="/buy-step-3"    element={<PrivateRoute><BuyStep3 /></PrivateRoute>} />
      <Route path="/buy-step-4"    element={<PrivateRoute><BuyStep4 /></PrivateRoute>} />

      {/* Broker / Admin only */}
      <Route path="/sell-step-1" element={<PrivateRoute roles={['broker','admin']}><SellStep1 /></PrivateRoute>} />
      <Route path="/sell-step-2" element={<PrivateRoute roles={['broker','admin']}><SellStep2 /></PrivateRoute>} />
      <Route path="/sell-step-3" element={<PrivateRoute roles={['broker','admin']}><SellStep3 /></PrivateRoute>} />
      <Route path="/sell-step-4" element={<PrivateRoute roles={['broker','admin']}><SellStep4 /></PrivateRoute>} />

      {/* Admin only */}
      <Route path="/admin" element={<PrivateRoute roles={['admin']}><AdminPanel /></PrivateRoute>} />

      {/* Catch-all 404 → redirect */}
      <Route path="*" element={<CatchAll />} />
    </Routes>
  );
};

export default AppRoutes;
