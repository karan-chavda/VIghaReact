import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import Toast from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { changePassword as apiChangePassword } from '../services/api';
import '../styles/Settings.css';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'gu', label: 'ગુજરાતી' }
];

const Settings = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { t, lang, changeLang } = useLang();
  const { isDark, toggleDarkMode } = useTheme();

  const [pwExpanded, setPwExpanded] = useState(false);
  const [langExpanded, setLangExpanded] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // ===== Language change is INLINE — no route navigation, no auth state touched =====
  const handleLanguageChange = (code) => {
    if (code === lang) return;
    changeLang(code); // updates context + persists in localStorage
    // Re-renders the UI in the new language. Session, auth token, and route are preserved.
  };

  const handleSave = async () => {
    if (!pwForm.current || !pwForm.next || !pwForm.confirm) {
      return setToast({ message: t('validation.required'), type: 'error' });
    }
    if (pwForm.next.length < 6) {
      return setToast({ message: t('validation.passwordLength'), type: 'error' });
    }
    if (pwForm.next !== pwForm.confirm) {
      return setToast({ message: t('settings.passwordMismatch'), type: 'error' });
    }
    setSaving(true);
    try {
      await apiChangePassword(pwForm.current, pwForm.next);
      setToast({ message: t('settings.passwordChanged'), type: 'success' });
      setPwForm({ current: '', next: '', confirm: '' });
      setPwExpanded(false);
    } catch (e) {
      setToast({ message: e.message, type: 'error' });
    }
    setSaving(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const currentLangLabel = LANGUAGES.find(l => l.code === lang)?.label || 'English';

  return (
    <div className="page-container">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <main className="settings-main">
        {/* Banner */}
        <div className="settings-banner">
          <span className="material-symbols-outlined" style={{ fontSize: '1.875rem' }}>settings</span>
          <h1 className="settings-banner-title">{t('settings.title')}</h1>
        </div>

        <div className="settings-list">
          {/* App Language — inline, expandable, NEVER navigates away */}
          <div className={`settings-item ${langExpanded ? '' : 'clickable'}`} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
              onClick={() => setLangExpanded(v => !v)}
            >
              <div className="settings-item-left">
                <div className="settings-item-icon-box">
                  <span className="material-symbols-outlined">language</span>
                </div>
                <div>
                  <h3 className="settings-item-title">{t('settings.appLanguage')}</h3>
                  <p className="settings-item-desc">{currentLangLabel}</p>
                </div>
              </div>
              <span className="material-symbols-outlined settings-item-arrow">
                {langExpanded ? 'expand_less' : 'expand_more'}
              </span>
            </div>

            {langExpanded && (
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {LANGUAGES.map(l => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => handleLanguageChange(l.code)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '0.75rem 1rem',
                      background: lang === l.code ? 'rgba(15, 118, 110, 0.1)' : 'transparent',
                      border: `1px solid ${lang === l.code ? 'var(--color-primary)' : 'var(--border-slate-200)'}`,
                      borderRadius: '0.75rem',
                      cursor: 'pointer',
                      fontSize: '0.95rem',
                      color: 'var(--text-slate-800)',
                      fontWeight: lang === l.code ? 600 : 400
                    }}
                  >
                    <span>{l.label}</span>
                    {lang === l.code && (
                      <span className="material-symbols-outlined" style={{ fontSize: '20px', color: 'var(--color-primary)' }}>
                        check_circle
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dark Mode toggle */}
          <div
            className="settings-item clickable"
            onClick={toggleDarkMode}
            role="switch"
            aria-checked={isDark}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleDarkMode(); } }}
          >
            <div className="settings-item-left">
              <div className="settings-item-icon-box">
                <span className="material-symbols-outlined">{isDark ? 'dark_mode' : 'light_mode'}</span>
              </div>
              <div>
                <h3 className="settings-item-title">{t('settings.darkMode')}</h3>
                <p className="settings-item-desc">{t('settings.darkModeDesc')}</p>
              </div>
            </div>
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '36px', color: isDark ? 'var(--color-primary)' : '#94a3b8' }}
            >
              {isDark ? 'toggle_on' : 'toggle_off'}
            </span>
          </div>

          {/* Change Password — expandable */}
          <div className={`settings-item ${pwExpanded ? '' : 'clickable'}`} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
              onClick={() => setPwExpanded(v => !v)}
            >
              <div className="settings-item-left">
                <div className="settings-item-icon-box">
                  <span className="material-symbols-outlined">key</span>
                </div>
                <div>
                  <h3 className="settings-item-title">{t('settings.changePassword')}</h3>
                  <p className="settings-item-desc">{t('settings.changePasswordDesc')}</p>
                </div>
              </div>
              <span className="material-symbols-outlined settings-item-arrow">
                {pwExpanded ? 'expand_less' : 'expand_more'}
              </span>
            </div>

            {pwExpanded && (
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <input
                  className="auth-input"
                  type="password"
                  placeholder={t('settings.currentPassword')}
                  value={pwForm.current}
                  onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
                />
                <input
                  className="auth-input"
                  type="password"
                  placeholder={t('settings.newPassword')}
                  value={pwForm.next}
                  onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
                />
                <input
                  className="auth-input"
                  type="password"
                  placeholder={t('settings.confirmPassword')}
                  value={pwForm.confirm}
                  onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
                />
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <button
                    className="btn-secondary"
                    onClick={() => { setPwExpanded(false); setPwForm({ current: '', next: '', confirm: '' }); }}
                    disabled={saving}
                  >
                    {t('settings.cancel')}
                  </button>
                  <button className="btn-primary" onClick={handleSave} disabled={saving}>
                    {saving ? t('settings.saving') : t('settings.save')}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Log Out */}
          <div className="settings-item clickable" onClick={handleLogout} style={{ borderColor: '#fecaca' }}>
            <div className="settings-item-left">
              <div className="settings-item-icon-box" style={{ backgroundColor: 'rgba(220, 38, 38, 0.1)', color: '#dc2626' }}>
                <span className="material-symbols-outlined">logout</span>
              </div>
              <div>
                <h3 className="settings-item-title" style={{ color: '#dc2626' }}>{t('settings.logOut')}</h3>
                <p className="settings-item-desc">{t('settings.logOutDesc')}</p>
              </div>
            </div>
            <span className="material-symbols-outlined settings-item-arrow">chevron_right</span>
          </div>
        </div>
      </main>
      <BottomNav active="settings" />
    </div>
  );
};

export default Settings;

