import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import '../styles/RoleSelection.css';

const RoleSelection = () => {
  const navigate = useNavigate();
  const { t } = useLang();
  const { isLoggedIn, loading } = useAuth();
  const [selectedRole, setSelectedRole] = useState('buyer');

  // Already-logged-in users never need to pick a role again.
  useEffect(() => {
    if (!loading && isLoggedIn) {
      navigate('/dashboard', { replace: true });
    }
  }, [loading, isLoggedIn, navigate]);

  if (loading || isLoggedIn) return null;

  const roles = [
    { id: 'buyer',  title: t('role.buyer'),  desc: t('role.buyerDesc'),  icon: 'person' },
    { id: 'broker', title: t('role.broker'), desc: t('role.brokerDesc'), icon: 'real_estate_agent' },
    { id: 'admin',  title: t('role.admin'),  desc: t('role.adminDesc'),  icon: 'admin_panel_settings' },
  ];

  const handleContinue = () => {
    navigate('/auth', { state: { role: selectedRole } });
  };

  return (
    <div className="role-page">
      <div className="role-container">
        {/* Left Info Panel */}
        <div className="role-info-panel">
          <div className="role-info-logo">
            <span className="material-symbols-outlined role-info-logo-icon">corporate_fare</span>
          </div>
          <div>
            <h1 className="role-info-title">
              {t('role.welcome')} <span className="role-info-highlight">{t('app.title')}</span>
            </h1>
            <p className="role-info-desc">{t('role.desc')}</p>
          </div>
        </div>

        {/* Right Card Panel */}
        <div className="role-card">
          <h2 className="role-card-title">
            <span className="material-symbols-outlined role-card-title-icon">badge</span>
            {t('role.title')}
          </h2>

          <div className="role-options">
            {roles.map((item) => (
              <div
                key={item.id}
                className={`role-option ${selectedRole === item.id ? 'selected' : ''}`}
                onClick={() => setSelectedRole(item.id)}
              >
                <div className="role-option-content">
                  <div className={`role-option-icon-box ${selectedRole === item.id ? 'selected' : ''}`}>
                    <span className="material-symbols-outlined" style={{ fontSize: '1.5rem' }}>{item.icon}</span>
                  </div>
                  <div className="role-option-text">
                    <h3 className="role-option-title">{item.title}</h3>
                    <p className="role-option-desc">{item.desc}</p>
                  </div>
                  <div className={`role-option-check ${selectedRole === item.id ? 'visible' : ''}`}>
                    <span className="material-symbols-outlined" style={{ fontSize: '14px', fontWeight: 700 }}>check</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="role-buttons">
            <button className="role-btn-primary" onClick={handleContinue}>
              {t('role.continueLogin')}
              <span className="material-symbols-outlined role-btn-arrow" style={{ fontSize: '14px' }}>arrow_forward</span>
            </button>
            <button className="role-btn-secondary" onClick={handleContinue}>
              {t('role.createAccount')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoleSelection;

