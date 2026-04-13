import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = ({ toggleDarkMode, isDark }) => {
  const { user } = useAuth();
  const initial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <Link to="/dashboard" className="navbar-brand">Vigha</Link>
      </div>
      <div className="navbar-right">
        <button className="navbar-icon-btn" onClick={toggleDarkMode} aria-label="Toggle dark mode">
          <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
        <Link to="/profile" className="navbar-avatar">{initial}</Link>
      </div>
    </nav>
  );
};

export default Navbar;

