import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { getMyProperties as fetchMyProperties, getMyRequests, deleteProperty } from '../services/api';
import Toast from '../components/Toast';
import BottomNav from '../components/BottomNav';
import '../styles/MyProperties.css';

const getThumbnail = (prop) => {
  if (!prop?.images) return null;
  const first = String(prop.images).split(',').map(s => s.trim()).filter(Boolean)[0];
  return first || null;
};

const MyProperties = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLang();
  const [activeTab, setActiveTab] = useState('sale');
  const [properties, setProperties] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [propsData, reqsData] = await Promise.all([
        fetchMyProperties().catch(() => ({ properties: [] })),
        getMyRequests().catch(() => ({ requests: [] }))
      ]);
      setProperties(propsData.properties || []);
      setRequests(reqsData.requests || []);
    } catch (e) {
      setError(e.message || t('myProps.loadError'));
    }
    setLoading(false);
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation(); // don't trigger card click → navigate to detail
    if (!window.confirm(t('myProps.confirmDelete'))) return;
    try {
      await deleteProperty(id);
      setProperties(properties.filter(p => p.id !== id));
      setToast({ message: t('myProps.deleted'), type: 'success' });
    } catch (error) {
      setToast({ message: error.message, type: 'error' });
    }
  };

  return (
    <div className="page-container">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <main className="myprops-main">
        {/* Banner */}
        <div className="myprops-banner">
          <span className="material-symbols-outlined" style={{ fontSize: '1.875rem' }}>real_estate_agent</span>
          <h1 className="myprops-banner-title">{t('myProps.title')}</h1>
        </div>

        {/* Tabs */}
        <div className="myprops-tabs">
          <button
            className={`myprops-tab ${activeTab === 'sale' ? 'active' : ''}`}
            onClick={() => setActiveTab('sale')}
          >
            {t('myProps.forSale')} ({properties.length})
          </button>
          <button
            className={`myprops-tab ${activeTab === 'looking' ? 'active' : ''}`}
            onClick={() => setActiveTab('looking')}
          >
            {t('myProps.lookingFor')} ({requests.length})
          </button>
        </div>

        {/* Loading / Error */}
        {loading && (
          <div className="myprops-empty-card">
            <p>{t('common.loading')}</p>
          </div>
        )}
        {!loading && error && (
          <div className="myprops-empty-card">
            <p>{error}</p>
            <button className="myprops-add-btn" onClick={loadData} style={{ marginTop: '0.5rem' }}>
              {t('common.retry')}
            </button>
          </div>
        )}

        {/* Content */}
        {!loading && !error && (activeTab === 'sale' ? (
          properties.length > 0 ? (
            <div className="myprops-list">
              {properties.map((prop) => {
                const thumb = getThumbnail(prop);
                return (
                  <div
                    key={prop.id}
                    className="myprops-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/property/${prop.id}`)}
                    onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/property/${prop.id}`); }}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="myprops-card-top">
                      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                        {thumb && (
                          <img
                            src={thumb}
                            alt=""
                            style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '0.5rem', flexShrink: 0 }}
                          />
                        )}
                        <div>
                          <h3 className="myprops-card-title">{prop.title}</h3>
                          <p className="myprops-card-location">📍 {prop.location}</p>
                        </div>
                      </div>
                      <span className={`myprops-status status-${prop.status.toLowerCase()}`}>{prop.status}</span>
                    </div>
                    <div className="myprops-card-details">
                      <span>₹{Number(prop.price).toLocaleString()}</span>
                      <span>{prop.land_type}</span>
                      <span>{prop.posted_ago}</span>
                    </div>
                    <div className="myprops-card-actions">
                      <button
                        className="myprops-delete-btn"
                        onClick={(e) => handleDelete(e, prop.id)}
                      >
                        {t('myProps.delete')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="myprops-empty-card">
              <div className="myprops-empty-icon">
                <span className="material-symbols-outlined" style={{ fontSize: '3rem' }}>holiday_village</span>
              </div>
              <h2 className="myprops-empty-title">{t('myProps.noListed')}</h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-slate-500)', marginBottom: '0.75rem' }}>
                {t('myProps.noListedDesc')}
              </p>
              {(user?.role === 'broker' || user?.role === 'admin') && (
                <Link to="/sell-step-1" className="myprops-add-btn">
                  <span className="material-symbols-outlined myprops-add-icon" style={{ fontSize: '1.25rem' }}>add</span>
                  {t('myProps.addProperty')}
                </Link>
              )}
            </div>
          )
        ) : (
          requests.length > 0 ? (
            <div className="myprops-list">
              {requests.map((req) => (
                <div key={req.id} className="myprops-card">
                  <div className="myprops-card-top">
                    <div>
                      <h3 className="myprops-card-title">{req.land_type || t('myProps.lookingFor')}</h3>
                      <p className="myprops-card-location">📍 {req.location}</p>
                    </div>
                  </div>
                  <div className="myprops-card-details">
                    <span>₹{Number(req.budget_min).toLocaleString()} - ₹{Number(req.budget_max).toLocaleString()}</span>
                    <span>{req.land_type || '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="myprops-empty-card">
              <div className="myprops-empty-icon">
                <span className="material-symbols-outlined" style={{ fontSize: '3rem' }}>search</span>
              </div>
              <h2 className="myprops-empty-title">{t('myProps.noRequests')}</h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-slate-500)', marginBottom: '0.75rem' }}>
                {t('myProps.noRequestsDesc')}
              </p>
              <Link to="/buy-step-1" className="myprops-add-btn">
                <span className="material-symbols-outlined myprops-add-icon" style={{ fontSize: '1.25rem' }}>add</span>
                {t('myProps.createRequest')}
              </Link>
            </div>
          )
        ))}
      </main>
      <BottomNav active="sell" />
    </div>
  );
};

export default MyProperties;

