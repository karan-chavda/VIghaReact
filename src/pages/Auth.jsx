import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { registerUser, loginUser } from '../services/api';
import Toast from '../components/Toast';
import Footer from '../components/Footer';
import '../styles/Auth.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Auth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, user, isLoggedIn, loading: authLoading } = useAuth();
  const { t } = useLang();

  // If a session is already active, never show the auth form — bounce to the right home.
  useEffect(() => {
    if (!authLoading && isLoggedIn) {
      navigate(user?.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [authLoading, isLoggedIn, user, navigate]);

  const passedRole = location.state?.role || 'buyer';

  const [isLogin, setIsLogin] = useState(true);
  const [isBroker, setIsBroker] = useState(passedRole === 'broker');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [signupForm, setSignupForm] = useState({
    firstName: '', lastName: '', email: '', password: '', agencyName: ''
  });

  const showToast = (message, type = 'error') => setToast({ message, type });

  const handleLogin = async () => {
    if (!loginForm.email || !loginForm.password) {
      return showToast(t('auth.toastFillFields'));
    }
    if (!EMAIL_RE.test(loginForm.email)) {
      return showToast(t('validation.emailFormat'));
    }
    setLoading(true);
    try {
      const data = await loginUser(loginForm);
      login(data.user, data.token);
      showToast(t('auth.toastLoginSuccess'), 'success');
      setTimeout(() => {
        if (data.user.role === 'admin') navigate('/admin');
        else navigate('/dashboard');
      }, 500);
    } catch (error) {
      showToast(error.message);
    }
    setLoading(false);
  };

  const handleRegister = async () => {
    if (!signupForm.firstName || !signupForm.email || !signupForm.password) {
      return showToast(t('auth.toastFillRequired'));
    }
    if (!EMAIL_RE.test(signupForm.email)) {
      return showToast(t('validation.emailFormat'));
    }
    if (signupForm.password.length < 6) {
      return showToast(t('validation.passwordLength'));
    }
    setLoading(true);
    try {
      const role = isBroker ? 'broker' : passedRole;
      const data = await registerUser({
        name: `${signupForm.firstName} ${signupForm.lastName}`.trim(),
        email: signupForm.email,
        password: signupForm.password,
        role: role,
        agency_name: isBroker ? signupForm.agencyName : null
      });
      login(data.user, data.token);
      showToast(t('auth.toastAccountCreated'), 'success');
      setTimeout(() => navigate('/dashboard'), 500);
    } catch (error) {
      showToast(error.message);
    }
    setLoading(false);
  };

  return (
    <div className="auth-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="auth-container">
        <div className="auth-logo-section">
          <div className="auth-logo-box">
            <span className="material-symbols-outlined auth-logo-icon">corporate_fare</span>
          </div>
          <h1 className="auth-title">{t('app.title')}</h1>
          <p className="auth-subtitle">{t('app.subtitle')}</p>
        </div>

        <div className="auth-card">
          <div className="auth-card-gradient-bar"></div>

          <div className="auth-form-section">
            <div className="auth-form-header">
              <h2 className="auth-form-title">{isLogin ? t('auth.welcomeBack') : t('auth.createAccount')}</h2>
              <p className="auth-form-desc">{isLogin ? t('auth.signInDesc') : t('auth.signUpDesc')}</p>
            </div>

            {isLogin ? (
              <div className="auth-form-fields">
                <div className="auth-field">
                  <label className="auth-label">{t('auth.email')}</label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>mail</span>
                    </span>
                    <input
                      className="auth-input with-icon"
                      placeholder={t('auth.emailPh')}
                      type="email"
                      value={loginForm.email}
                      onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label className="auth-label">{t('auth.password')}</label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>lock</span>
                    </span>
                    <input
                      className="auth-input with-icon"
                      placeholder="••••••••"
                      type="password"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleLogin(); }}
                    />
                  </div>
                </div>

                <button className="auth-submit-btn" onClick={handleLogin} disabled={loading}>
                  {loading ? t('auth.signingIn') : t('auth.signIn')}
                  <span className="material-symbols-outlined auth-submit-icon" style={{ fontSize: '20px' }}>login</span>
                </button>

                <div className="auth-toggle">
                  <span className="auth-toggle-text">{t('auth.noAccount')} </span>
                  <button className="auth-toggle-btn" onClick={() => setIsLogin(false)}>{t('auth.signUp')}</button>
                </div>
              </div>
            ) : (
              <div className="auth-form-fields">
                <div className="auth-name-row">
                  <input
                    className="auth-input"
                    placeholder={t('auth.firstName')}
                    value={signupForm.firstName}
                    onChange={(e) => setSignupForm({ ...signupForm, firstName: e.target.value })}
                  />
                  <input
                    className="auth-input"
                    placeholder={t('auth.lastName')}
                    value={signupForm.lastName}
                    onChange={(e) => setSignupForm({ ...signupForm, lastName: e.target.value })}
                  />
                </div>

                <input
                  className="auth-input"
                  placeholder={t('auth.email')}
                  type="email"
                  value={signupForm.email}
                  onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                />

                <input
                  className="auth-input"
                  placeholder={t('auth.passwordHint')}
                  type="password"
                  value={signupForm.password}
                  onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleRegister(); }}
                />

                <div className="auth-broker-box">
                  <label className="auth-broker-label">
                    <input
                      type="checkbox"
                      className="auth-checkbox"
                      checked={isBroker}
                      onChange={(e) => setIsBroker(e.target.checked)}
                    />
                    <span>{t('auth.iAmBroker')}</span>
                  </label>
                  {isBroker && (
                    <div className="auth-broker-field">
                      <input
                        className="auth-input auth-broker-input"
                        placeholder={t('auth.agencyName')}
                        value={signupForm.agencyName}
                        onChange={(e) => setSignupForm({ ...signupForm, agencyName: e.target.value })}
                      />
                    </div>
                  )}
                </div>

                <button className="auth-submit-btn" onClick={handleRegister} disabled={loading}>
                  {loading ? t('auth.creating') : t('auth.createAccount')}
                  <span className="material-symbols-outlined auth-submit-icon" style={{ fontSize: '20px' }}>person_add</span>
                </button>

                <div className="auth-toggle">
                  <span className="auth-toggle-text">{t('auth.haveAccount')} </span>
                  <button className="auth-toggle-btn" onClick={() => setIsLogin(true)}>{t('auth.signInLink')}</button>
                </div>
              </div>
            )}
          </div>
        </div>

        <Footer />
      </div>
    </div>
  );
};

export default Auth;

