import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import CircularProgress from '../components/CircularProgress';
import LocationSelect from '../components/LocationSelect';
import Toast from '../components/Toast';
import { useLang } from '../context/LanguageContext';
import '../styles/Buy.css';

const BuyStep2 = () => {
  const navigate = useNavigate();
  const { t } = useLang();
  const saved = JSON.parse(sessionStorage.getItem('buyForm') || '{}');

  const [form, setForm] = useState({
    state: saved.state || '',
    stateCode: saved.stateCode || '',
    district: saved.district || '',
    districtCode: saved.districtCode || '',
    taluka: saved.taluka || '',
    talukaCode: saved.talukaCode || '',
    village: saved.village || '',
    villageCode: saved.villageCode || '',
    placeType: saved.placeType || ''
  });
  const [toast, setToast] = useState(null);

  const handleNext = () => {
    if (!form.state || !form.stateCode || !form.district || !form.districtCode ||
        !form.taluka || !form.talukaCode || !form.village || !form.villageCode) {
      setToast({ message: t('validation.locationIncomplete'), type: 'error' });
      return;
    }
    sessionStorage.setItem('buyForm', JSON.stringify({
      ...saved, ...form,
      location: `${form.village}, ${form.taluka}, ${form.district}, ${form.state}`
    }));
    navigate('/buy-step-3');
  };

  return (
    <main className="buy-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="step-form-container">
        <div className="step-form-header">
          <div>
            <h1>{t('buy.step2Title')}</h1>
            <p>{t('buy.step2Desc')}</p>
          </div>
          <CircularProgress step={2} total={4} />
        </div>

        <div className="step-form-body">
          <div className="buy-grid-2" style={{ marginBottom: '2rem' }}>
            <LocationSelect variant="buy" value={form} onChange={setForm} />
          </div>

          <div className="info-box">
            <span className="material-symbols-outlined info-icon">info</span>
            <p>{t('buy.locationInfo')}</p>
          </div>
        </div>

        <div className="step-form-footer">
          <button className="btn-secondary" onClick={() => navigate('/buy-step-1')}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_back</span> {t('sell.back')}
          </button>
          <button className="btn-primary" onClick={handleNext}>
            {t('sell.nextStep')} <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_forward</span>
          </button>
        </div>
      </div>
      <BottomNav active="matches" />
    </main>
  );
};

export default BuyStep2;

