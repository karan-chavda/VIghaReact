import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { getDashboardStats, getMyProperties as fetchMyProperties } from '../services/api';
import BottomNav from '../components/BottomNav';
import '../styles/Dashboard.css';

const getThumbnail = (prop) => {
  if (!prop?.images) return null;
  const first = String(prop.images).split(',').map(s => s.trim()).filter(Boolean)[0];
  return first || null;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLang();
  const [stats, setStats] = useState({ properties: 0, requests: 0, matches: 0 });
  const [recentProperties, setRecentProperties] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const statsData = await getDashboardStats();
      setStats(statsData.stats || { properties: 0, requests: 0, matches: 0 });

      const propsData = await fetchMyProperties();
      setRecentProperties((propsData.properties || []).slice(0, 3));
    } catch (e) {
      setError(e.message || t('dashboard.loadError'));
    }
    setLoading(false);
  };

  const roleSubtitle =
    user?.role === 'broker' ? t('dashboard.bannerSubBroker')
    : user?.role === 'admin' ? t('dashboard.bannerSubAdmin')
    : t('dashboard.bannerSubBuyer');

  const statCards = [
    { label: t('dashboard.forSale'),    count: stats.properties || 0 },
    { label: t('dashboard.lookingFor'), count: stats.requests || 0 },
    { label: t('dashboard.matches'),    count: stats.matches || 0 },
  ];

  return (
    <div className="page-container">
      <main className="dashboard-main">
        {/* Welcome Banner */}
        <div className="dashboard-banner">
          <div className="hero-blur-circle-1"></div>
          <div className="hero-blur-circle-2"></div>
          <div className="dashboard-banner-content">
            <h1 className="dashboard-welcome">{t('dashboard.welcome')}, {user?.name || 'User'}! 👋</h1>
            <div className="dashboard-welcome-sub">
              <span className="dashboard-badge">{t('dashboard.idLabel')}: {user?.id || '—'}</span>
              <span className="dashboard-role">{roleSubtitle}</span>
            </div>
          </div>
        </div>

        {/* Action Cards */}
        <div className="dashboard-actions">
          {(user?.role === 'broker' || user?.role === 'admin') && (
            <Link to="/sell-step-1" className="dashboard-action-card">
              <div className="dashboard-action-icon-box">
                <span className="material-symbols-outlined" style={{ fontSize: '2.25rem' }}>add_home</span>
              </div>
              <h3 className="dashboard-action-title">{t('dashboard.sellProperty')}</h3>
              <p className="dashboard-action-desc">{t('dashboard.sellDesc')}</p>
            </Link>
          )}
          <Link to="/buy-step-1" className="dashboard-action-card">
            <div className="dashboard-action-icon-box">
              <span className="material-symbols-outlined" style={{ fontSize: '2.25rem' }}>search</span>
            </div>
            <h3 className="dashboard-action-title">{t('dashboard.buyProperty')}</h3>
            <p className="dashboard-action-desc">{t('dashboard.buyDesc')}</p>
          </Link>
          {user?.role === 'admin' && (
            <Link to="/admin" className="dashboard-action-card">
              <div className="dashboard-action-icon-box">
                <span className="material-symbols-outlined" style={{ fontSize: '2.25rem' }}>admin_panel_settings</span>
              </div>
              <h3 className="dashboard-action-title">{t('dashboard.adminPanel')}</h3>
              <p className="dashboard-action-desc">{t('dashboard.adminDesc')}</p>
            </Link>
          )}
        </div>

        {/* Stats */}
        <div className="dashboard-stats">
          {statCards.map((stat, i) => (
            <div key={i} className="dashboard-stat-card">
              <p className="dashboard-stat-count">{stat.count}</p>
              <p className="dashboard-stat-label">{stat.label}</p>
            </div>
          ))}
        </div>

        {error && (
          <div className="dashboard-properties-section" style={{ textAlign: 'center', padding: '1rem' }}>
            <p style={{ color: '#dc2626', marginBottom: '0.5rem' }}>{error}</p>
            <button className="dashboard-empty-btn" onClick={loadDashboard}>
              {t('common.retry')}
            </button>
          </div>
        )}

        {/* My Properties Section */}
        <div className="dashboard-properties-section">
          <div className="dashboard-properties-header">
            <h2 className="dashboard-properties-title">
              <span className="material-symbols-outlined dashboard-properties-icon">real_estate_agent</span>
              {t('dashboard.myProperties')}
            </h2>
            <Link to="/my-properties" className="dashboard-properties-link">{t('dashboard.viewAll')}</Link>
          </div>

          {loading ? (
            <p style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-slate-500)' }}>
              {t('common.loading')}
            </p>
          ) : recentProperties.length > 0 ? (
            <div className="dashboard-properties-list">
              {recentProperties.map((prop) => {
                const thumb = getThumbnail(prop);
                return (
                  <div
                    key={prop.id}
                    className="dashboard-property-item"
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/property/${prop.id}`)}
                    onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/property/${prop.id}`); }}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="dashboard-property-info" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flex: 1 }}>
                      {thumb && (
                        <img
                          src={thumb}
                          alt=""
                          style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '0.5rem', flexShrink: 0 }}
                        />
                      )}
                      <div>
                        <h4>{prop.title}</h4>
                        <p>{prop.location} • ₹{Number(prop.price).toLocaleString()}</p>
                      </div>
                    </div>
                    <span className={`dashboard-property-status status-${prop.status.toLowerCase()}`}>
                      {prop.status}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="dashboard-properties-empty">
              <div className="empty-state-icon">
                <span className="material-symbols-outlined" style={{ fontSize: '1.875rem' }}>inventory_2</span>
              </div>
              <h4 className="dashboard-empty-title">{t('dashboard.noProperties')}</h4>
              <p className="dashboard-empty-desc">{t('dashboard.noPropertiesDesc')}</p>
              {(user?.role === 'broker' || user?.role === 'admin') && (
                <button className="dashboard-empty-btn" onClick={() => navigate('/sell-step-1')}>
                  {t('dashboard.addNew')}
                </button>
              )}
            </div>
          )}
        </div>
      </main>
      <BottomNav active="dashboard" />
    </div>
  );
};

export default Dashboard;

