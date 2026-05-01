import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import Navbar from './components/Navbar';
import AppRoutes from './routes/AppRoutes';
import './styles/global.css';

const App = () => {
  const location = useLocation();
  const { loading } = useAuth();
  const { isDark, toggleDarkMode } = useTheme();

  // Hide Navbar on language, role-selection, and auth pages
  const hideNavPaths = ['/', '/auth', '/role-selection'];
  const showNav = !hideNavPaths.includes(location.pathname);

  if (loading) return null; // Wait for auth to load

  return (
    <div className="app-wrapper">
      {showNav && <Navbar toggleDarkMode={toggleDarkMode} isDark={isDark} />}
      <AppRoutes />
    </div>
  );
};

export default App;


