import React from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../context/LanguageContext';
import './BottomNav.css';

const navItems = [
  { path: '/dashboard',     icon: 'dashboard',          tKey: 'nav.dashboard',     key: 'dashboard' },
  { path: '/my-properties', icon: 'real_estate_agent',  tKey: 'nav.myProperties',  key: 'sell' },
  { path: '/matches',       icon: 'handshake',          tKey: 'nav.matches',       key: 'matches' },
  { path: '/profile',       icon: 'person',             tKey: 'nav.profile',       key: 'profile' },
  { path: '/settings',      icon: 'settings',           tKey: 'nav.settings',      key: 'settings' },
];

const BottomNav = ({ active }) => {
  const { t } = useLang();
  return (
    <div className="bottom-nav">
      <div className="bottom-nav-inner">
        {navItems.map((item) => (
          <Link
            key={item.key}
            to={item.path}
            className={`bottom-nav-item ${active === item.key ? 'active' : ''}`}
          >
            {active === item.key && <span className="bottom-nav-indicator"></span>}
            <span className={`material-symbols-outlined bottom-nav-icon ${active === item.key ? 'filled' : ''}`}>
              {item.icon}
            </span>
            <span className="bottom-nav-label">{t(item.tKey)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default BottomNav;

