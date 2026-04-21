import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import Toast from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { getProperty, requestContact } from '../services/api';
import '../styles/PropertyDetail.css';

const splitImages = (s) => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const splitFeatures = (s) => String(s || '').split(',').map(x => x.trim()).filter(Boolean);

const PropertyDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLang();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [requested, setRequested] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    setRequested(false);
    getProperty(id)
      .then((data) => {
        if (!alive) return;
        setProperty(data);
      })
      .catch((e) => {
        if (!alive) return;
        setError(e.message || t('detail.loadError'));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, [id, t]);

  const handleRequestContact = async () => {
    if (requesting || requested) return;
    setRequesting(true);
    try {
      await requestContact(id);
      setRequested(true);
      setToast({ message: t('detail.requestSent'), type: 'success' });
    } catch (e) {
      setToast({ message: e.message || t('detail.requestFailed'), type: 'error' });
    }
    setRequesting(false);
  };

  // ===== Loading / error states =====
  if (loading) {
    return (
      <div className="page-container">
        <main className="detail-main">
          <div className="detail-empty">
            <p>{t('detail.loading')}</p>
          </div>
        </main>
        <BottomNav active="matches" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="page-container">
        <main className="detail-main">
          <div className="detail-back-bar">
            <button className="detail-back-btn" onClick={() => navigate(-1)}>
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>arrow_back</span>
              {t('detail.back')}
            </button>
          </div>
          <div className="detail-empty">
            <span className="material-symbols-outlined detail-empty-icon">error_outline</span>
            <p>{error || t('detail.notFound')}</p>
            <button className="detail-retry-btn" onClick={() => navigate('/dashboard')}>
              {t('nav.dashboard')}
            </button>
          </div>
        </main>
        <BottomNav active="matches" />
      </div>
    );
  }

  // ===== Loaded state =====
  const images = splitImages(property.images);
  const features = splitFeatures(property.features);
  const isOwner = user && Number(user.id) === Number(property.broker_id);
  const showContact = property.contact_visible;

  const statusKey = property.status === 'SOLD'
    ? 'admin.statusSold'
    : property.status === 'HIDDEN'
      ? 'admin.statusHidden'
      : 'admin.statusActive';

  return (
    <div className="page-container">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <main className="detail-main">
        <div className="detail-back-bar">
          <button className="detail-back-btn" onClick={() => navigate(-1)}>
            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>arrow_back</span>
            {t('detail.back')}
          </button>
        </div>

        {/* Image gallery */}
        {images.length > 0 ? (
          <div className="detail-gallery">
            <img className="detail-gallery-main" src={images[0]} alt={property.title} />
            <div className="detail-gallery-side">
              {images[1] && <img className="detail-gallery-thumb" src={images[1]} alt="" />}
              {images[2] && <img className="detail-gallery-thumb" src={images[2]} alt="" />}
            </div>
          </div>
        ) : (
          <div className="detail-gallery-empty">
            <span className="material-symbols-outlined" style={{ fontSize: '4rem' }}>image</span>
          </div>
        )}

        {/* Title + status + meta */}
        <div className="detail-header">
          <div className="detail-header-top">
            <h1 className="detail-title">{property.title}</h1>
            <span className={`detail-status status-${String(property.status).toLowerCase()}`}>
              {t(statusKey)}
            </span>
          </div>
          <p className="detail-location">📍 {property.location}</p>
          <div className="detail-meta">
            <div className="detail-meta-item">
              <span className="detail-meta-label">{t('admin.colPrice')}</span>
              <span className="detail-meta-value detail-price">
                ₹{Number(property.price).toLocaleString()}
              </span>
            </div>
            {property.area_value && (
              <div className="detail-meta-item">
                <span className="detail-meta-label">{t('detail.area')}</span>
                <span className="detail-meta-value">
                  {property.area_value} {property.area_unit}
                </span>
              </div>
            )}
            <div className="detail-meta-item">
              <span className="detail-meta-label">{t('sell.landType')}</span>
              <span className="detail-meta-value">{property.land_type}</span>
            </div>
            <div className="detail-meta-item">
              <span className="detail-meta-label">{t('admin.colPosted')}</span>
              <span className="detail-meta-value">{property.posted_ago || '—'}</span>
            </div>
          </div>
        </div>

        {/* Body: description + features (left) | contact panel (right) */}
        <div className="detail-body">
          <div>
            {property.description && (
              <div className="detail-card" style={{ marginBottom: '1rem' }}>
                <h2>
                  <span className="material-symbols-outlined">description</span>
                  {t('detail.description')}
                </h2>
                <p>{property.description}</p>
              </div>
            )}

            <div className="detail-card">
              <h2>
                <span className="material-symbols-outlined">stars</span>
                {t('detail.features')}
              </h2>
              {features.length > 0 ? (
                <div className="detail-features">
                  {features.map((f) => (
                    <span key={f} className="detail-feature-chip">{f}</span>
                  ))}
                </div>
              ) : (
                <p>{t('detail.noFeatures')}</p>
              )}
            </div>
          </div>

          {/* Contact panel */}
          <div>
            <div className="detail-card detail-contact">
              <h2>
                <span className="material-symbols-outlined">person</span>
                {t('detail.contactInfo')}
              </h2>
              <p style={{ marginBottom: '0.5rem' }}>
                <strong>{t('detail.listedBy')}:</strong> {property.broker_name}
              </p>
              {property.broker_agency && (
                <p style={{ fontSize: '0.85rem' }}>
                  <strong>{t('detail.agency')}:</strong> {property.broker_agency}
                </p>
              )}

              {showContact ? (
                <>
                  {property.broker_email && (
                    <div className="detail-contact-row">
                      <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>mail</span>
                      <a href={`mailto:${property.broker_email}`}>{property.broker_email}</a>
                    </div>
                  )}
                  {property.broker_phone ? (
                    <div className="detail-contact-row">
                      <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>call</span>
                      <a href={`tel:${property.broker_phone}`}>{property.broker_phone}</a>
                    </div>
                  ) : (
                    <div className="detail-contact-row" style={{ color: 'var(--text-slate-500)' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>call</span>
                      {t('detail.noPhone')}
                    </div>
                  )}
                  {isOwner && (
                    <div className="detail-own-banner">{t('detail.ownProperty')}</div>
                  )}
                </>
              ) : (
                <div className="detail-contact-hidden">
                  <p>{t('detail.contactHiddenDesc')}</p>
                  <button
                    className="detail-contact-btn"
                    onClick={handleRequestContact}
                    disabled={requesting || requested}
                  >
                    {requesting
                      ? t('detail.requesting')
                      : requested
                        ? t('detail.requestSent')
                        : t('detail.requestContact')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <BottomNav active={isOwner ? 'sell' : 'matches'} />
    </div>
  );
};

export default PropertyDetail;

