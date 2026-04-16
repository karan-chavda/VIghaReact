import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addProperty, uploadPropertyImages } from '../services/api';
import Toast from '../components/Toast';
import BottomNav from '../components/BottomNav';
import CircularProgress from '../components/CircularProgress';
import { useLang } from '../context/LanguageContext';
import '../styles/Sell.css';

// Map of i18n keys → backend value (backend value stays English so DB stays consistent)
const FEATURE_KEYS = [
  { key: 'featureElectricity', value: 'Electricity' },
  { key: 'featureWater',       value: 'Water Well' },
  { key: 'featureFencing',     value: 'Fencing' },
  { key: 'featureCanal',       value: 'Canal Water' },
  { key: 'featureHighway',     value: 'Highway Access' },
  { key: 'featureFarmHouse',   value: 'Farm House' }
];

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_FILES = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const SellStep4 = () => {
  const navigate = useNavigate();
  const { t } = useLang();
  const fileInputRef = useRef(null);

  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [imageUrls, setImageUrls] = useState([]); // array of '/uploads/properties/xxx.jpg'
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'error') => setToast({ message, type });

  const toggleFeature = (value) => {
    setSelectedFeatures(prev =>
      prev.includes(value) ? prev.filter(f => f !== value) : [...prev, value]
    );
  };

  const handleFiles = async (filesList) => {
    const files = Array.from(filesList || []);
    if (files.length === 0) return;

    if (imageUrls.length + files.length > MAX_FILES) {
      return showToast(t('validation.tooManyFiles'));
    }
    for (const f of files) {
      if (!ALLOWED_TYPES.includes(f.type)) return showToast(t('validation.imageType'));
      if (f.size > MAX_FILE_BYTES) return showToast(t('validation.fileTooLarge'));
    }

    setUploading(true);
    try {
      const data = await uploadPropertyImages(files);
      setImageUrls(prev => [...prev, ...(data.urls || [])]);
    } catch (e) {
      showToast(e.message);
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (url) => {
    setImageUrls(prev => prev.filter(u => u !== url));
  };

  const handleSubmit = async () => {
    const saved = JSON.parse(sessionStorage.getItem('sellForm') || '{}');

    if (!saved.title || !saved.land_type || !saved.location || !saved.price) {
      return showToast(t('validation.required'));
    }

    setLoading(true);
    try {
      const propertyData = {
        ...saved,
        state_code: saved.stateCode,
        district_code: saved.districtCode,
        taluka_code: saved.talukaCode,
        village_code: saved.villageCode,
        features: selectedFeatures.join(', '),
        images: imageUrls.join(',')
      };
      await addProperty(propertyData);
      sessionStorage.removeItem('sellForm');
      showToast(t('sell.successAdded'), 'success');
      setTimeout(() => navigate('/dashboard'), 1000);
    } catch (error) {
      showToast(error.message);
    }
    setLoading(false);
  };

  return (
    <main className="sell-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="step-form-container">
        <div className="step-form-header">
          <div>
            <h1>{t('sell.step4Title')}</h1>
          </div>
          <CircularProgress step={4} total={4} />
        </div>

        <div className="sell-step4-body">
          {/* Photos Section */}
          <section>
            <h3 className="sell-section-title">
              <span className="material-symbols-outlined">add_photo_alternate</span> {t('sell.photos')}
            </h3>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => handleFiles(e.target.files)}
            />

            <div
              className="sell-upload-area"
              onClick={() => !uploading && fileInputRef.current?.click()}
              style={{ cursor: uploading ? 'wait' : 'pointer' }}
            >
              <span className="material-symbols-outlined sell-upload-icon">
                {uploading ? 'progress_activity' : 'cloud_upload'}
              </span>
              <p className="sell-upload-text">
                {uploading ? t('sell.uploading') : t('sell.uploadText')}
              </p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-slate-500)', marginTop: '0.25rem' }}>
                {t('sell.uploadHint')}
              </p>
            </div>

            {imageUrls.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1rem' }}>
                {imageUrls.map((url) => (
                  <div key={url} style={{ position: 'relative' }}>
                    <img
                      src={url}
                      alt={t('sell.imagePreview')}
                      style={{ width: '88px', height: '88px', objectFit: 'cover', borderRadius: '0.5rem', border: '1px solid var(--border-slate-200)' }}
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(url)}
                      title={t('sell.removeImage')}
                      style={{
                        position: 'absolute', top: '-6px', right: '-6px',
                        width: '22px', height: '22px', borderRadius: '50%',
                        background: '#dc2626', color: 'white', border: 'none',
                        cursor: 'pointer', fontSize: '14px', lineHeight: '1',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}
                    >×</button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Features Section */}
          <section>
            <h3 className="sell-section-title">
              <span className="material-symbols-outlined">stars</span> {t('sell.features')}
            </h3>
            <div className="sell-features-grid">
              {FEATURE_KEYS.map((f) => (
                <div
                  key={f.value}
                  className={`sell-feature-item ${selectedFeatures.includes(f.value) ? 'active' : ''}`}
                  onClick={() => toggleFeature(f.value)}
                >
                  {t(`sell.${f.key}`)}
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="step-form-footer">
          <button className="btn-secondary" onClick={() => navigate('/sell-step-3')}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_back</span> {t('sell.back')}
          </button>
          <button className="btn-primary" onClick={handleSubmit} disabled={loading || uploading}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>check_circle</span>
            {loading ? t('sell.submitting') : t('sell.submitProperty')}
          </button>
        </div>
      </div>
      <BottomNav active="sell" />
    </main>
  );
};

export default SellStep4;

