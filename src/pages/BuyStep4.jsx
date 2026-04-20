import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createBuyRequest } from '../services/api';
import Toast from '../components/Toast';
import BottomNav from '../components/BottomNav';
import CircularProgress from '../components/CircularProgress';
import { useLang } from '../context/LanguageContext';
import '../styles/Buy.css';

const ROAD_OPTIONS = [
  { value: 'Tar Road',  key: 'roadTar' },
  { value: 'Soil Road', key: 'roadSoil' }
];

const FEATURE_KEYS = [
  { value: 'Electricity',     key: 'featureElectricity' },
  { value: 'Water Well',      key: 'featureWater' },
  { value: 'Fencing',         key: 'featureFencing' },
  { value: 'Canal Water',     key: 'featureCanal' },
  { value: 'Nearby Highway',  key: 'featureHighway' },
  { value: 'Farm House',      key: 'featureFarmHouse' }
];

const BuyStep4 = () => {
  const navigate = useNavigate();
  const { t } = useLang();
  const [selectedRoad, setSelectedRoad] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [brokerNotes, setBrokerNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const toggleFeature = (f) => {
    setSelectedFeatures(prev =>
      prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f]
    );
  };

  const handleSubmit = async () => {
    const saved = JSON.parse(sessionStorage.getItem('buyForm') || '{}');

    if (!saved.location || !saved.budget_min || !saved.budget_max) {
      return setToast({ message: t('validation.required'), type: 'error' });
    }

    setLoading(true);
    try {
      const requestData = {
        ...saved,
        state_code: saved.stateCode,
        district_code: saved.districtCode,
        taluka_code: saved.talukaCode,
        village_code: saved.villageCode,
        road_type: selectedRoad,
        features: selectedFeatures.join(', '),
        notes: brokerNotes || saved.notes || ''
      };

      const data = await createBuyRequest(requestData);
      sessionStorage.removeItem('buyForm');

      const matchCount = data.matchesFound || 0;
      const msg = matchCount > 0
        ? `${t('buy.successCreated')} — ${matchCount} ${t('buy.matchesFound')}`
        : t('buy.successCreated');
      setToast({ message: msg, type: 'success' });
      setTimeout(() => navigate('/dashboard'), 1200);
    } catch (error) {
      setToast({ message: error.message, type: 'error' });
    }
    setLoading(false);
  };

  return (
    <main className="buy-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="step-form-container">
        <div className="step-form-header">
          <div>
            <h1>{t('buy.step4Title')}</h1>
            <p>{t('buy.step4Desc')}</p>
          </div>
          <CircularProgress step={4} total={4} />
        </div>

        <div className="buy-step4-body">
          {/* Road Access */}
          <section className="buy-step4-section">
            <h3 className="buy-step4-section-title">
              <span className="material-symbols-outlined">add_road</span> {t('buy.roadAccess')}
            </h3>
            <div className="buy-road-grid">
              {ROAD_OPTIONS.map((r) => (
                <label key={r.value} className="buy-road-option">
                  <input
                    type="radio"
                    name="road"
                    checked={selectedRoad === r.value}
                    onChange={() => setSelectedRoad(r.value)}
                  />
                  <div className="buy-road-option-inner">
                    <div className="buy-road-icon">
                      <span className="material-symbols-outlined">edit_road</span>
                    </div>
                    <div style={{ flexGrow: 1 }}>
                      <p className="buy-road-label">{t(`buy.${r.key}`)}</p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* Features */}
          <section className="buy-step4-section">
            <h3 className="buy-step4-section-title">
              <span className="material-symbols-outlined">stars</span> {t('buy.requiredFeatures')}
            </h3>
            <div className="buy-features-grid">
              {FEATURE_KEYS.map((f) => (
                <label key={f.value} className="buy-feature-option">
                  <input
                    type="checkbox"
                    checked={selectedFeatures.includes(f.value)}
                    onChange={() => toggleFeature(f.value)}
                  />
                  <div className="buy-feature-label">{t(`buy.${f.key}`)}</div>
                </label>
              ))}
            </div>
          </section>

          {/* Notes */}
          <section className="buy-step4-section">
            <h3 className="buy-step4-section-title">
              <span className="material-symbols-outlined">edit_note</span> {t('buy.notesForBroker')}
            </h3>
            <textarea
              className="buy-notes-textarea"
              placeholder={t('buy.notesBrokerPh')}
              value={brokerNotes}
              onChange={(e) => setBrokerNotes(e.target.value)}
            ></textarea>
          </section>
        </div>

        <div className="step-form-footer">
          <button className="btn-secondary" onClick={() => navigate('/buy-step-3')}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_back</span> {t('sell.back')}
          </button>
          <button className="btn-primary" onClick={handleSubmit} disabled={loading}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>check_circle</span>
            {loading ? t('buy.submitting') : t('buy.submitRequest')}
          </button>
        </div>
      </div>
      <BottomNav active="matches" />
    </main>
  );
};

export default BuyStep4;

