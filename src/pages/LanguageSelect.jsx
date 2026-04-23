import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import '../styles/LanguageSelect.css';

const languages = [
  { id: 'lang-en', name: 'English',   code: 'en' },
  { id: 'lang-hi', name: 'हिंदी',       code: 'hi' },
  { id: 'lang-gu', name: 'ગુજરાતી',     code: 'gu' },
];

const LanguageSelect = () => {
  const navigate = useNavigate();
  const { lang, changeLang, t } = useLang();
  const { isLoggedIn, loading } = useAuth();
  const [selected, setSelected] = useState('lang-' + lang);

  // If user is already authenticated, this onboarding screen should not appear —
  // bounce them to the dashboard. Language can be changed inline from Settings.
  useEffect(() => {
    if (!loading && isLoggedIn) {
      navigate('/dashboard', { replace: true });
    }
  }, [loading, isLoggedIn, navigate]);

  if (loading || isLoggedIn) return null;

  const handleSelect = (langItem) => {
    setSelected(langItem.id);
    changeLang(langItem.code);
  };

  return (
    <div className="lang-page">
      <div className="lang-container">
        <div className="lang-logo-section">
          <div className="lang-logo-box">
            <span className="material-symbols-outlined lang-logo-icon">corporate_fare</span>
          </div>
          <h1 className="lang-title">{t('app.title')}</h1>
          <p className="lang-subtitle">{t('app.subtitle')}</p>
        </div>

        <div className="lang-card">
          <div className="lang-card-header">
            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>language</span>
            <span className="lang-card-header-text">{t('lang.title')}</span>
          </div>

          <div className="lang-options">
            {languages.map((langItem) => (
              <div
                key={langItem.id}
                className={`lang-option ${selected === langItem.id ? 'selected' : ''}`}
                onClick={() => handleSelect(langItem)}
              >
                <div className="lang-option-info">
                  <span className="lang-option-name">{langItem.name}</span>
                  <span className="lang-option-code">{langItem.code}</span>
                </div>
                <div className={`lang-radio ${selected === langItem.id ? 'checked' : ''}`}>
                  {selected === langItem.id && <div className="lang-radio-inner"></div>}
                </div>
              </div>
            ))}
          </div>

          <button className="lang-continue-btn" onClick={() => navigate('/role-selection')}>
            {t('lang.continue')}
            <span className="material-symbols-outlined lang-arrow-icon">arrow_forward</span>
          </button>
        </div>

        <Footer />
      </div>
    </div>
  );
};

export default LanguageSelect;

