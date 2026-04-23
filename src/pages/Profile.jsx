import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import BottomNav from '../components/BottomNav';
import '../styles/Profile.css';

const Profile = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { t } = useLang();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  // Map raw role from backend → translated label.
  const roleLabel = user?.role === 'admin'
    ? t('role.admin')
    : user?.role === 'broker'
      ? t('role.broker')
      : t('role.buyer');

  const profileFields = [
    { label: t('profile.name'),  value: user?.name || '—' },
    { label: t('profile.email'), value: user?.email || '—' },
    { label: t('profile.role'),  value: user?.role ? roleLabel : '—' },
    { label: t('profile.phone'), value: user?.phone || t('profile.notProvided') },
  ];

  return (
    <div className="page-container">
      {/* Profile Header */}
      <div className="profile-header">
        <div className="profile-header-content">
          <div className="profile-avatar-wrapper">
            <div className="profile-avatar-placeholder">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
          </div>
          <h1 className="profile-name">{user?.name || 'User'}</h1>
          <p className="profile-id">{t('dashboard.idLabel')}: VIGHA-{user?.id || '0000'}</p>
        </div>
      </div>

      {/* Profile Card */}
      <div className="profile-card-wrapper">
        <div className="profile-card">
          <div className="profile-section">
            <h2 className="profile-section-title">
              <span className="material-symbols-outlined" style={{ color: 'var(--color-primary)' }}>person</span>
              {t('profile.personalInfo')}
            </h2>
            <div className="profile-info-grid">
              {profileFields.map((field, i) => (
                <div key={i} className="profile-info-item">
                  <span className="profile-info-label">{field.label}</span>
                  <span className="profile-info-value">{field.value}</span>
                </div>
              ))}
            </div>
          </div>

          <button className="profile-logout-btn" onClick={handleLogout}>
            {t('profile.logOut')}
          </button>
        </div>
      </div>

      <BottomNav active="profile" />
    </div>
  );
};

export default Profile;

