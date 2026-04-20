import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import CircularProgress from '../components/CircularProgress';
import Toast from '../components/Toast';
import { useLang } from '../context/LanguageContext';
import '../styles/Buy.css';

const LAND_TYPES = [
  { value: 'Agricultural Land', key: 'agricultural' },
  { value: 'Residential Plot',  key: 'residential' },
  { value: 'Commercial',        key: 'commercial' },
  { value: 'Industrial',        key: 'industrial' }
];

const BuyStep1 = () => {
  const navigate = useNavigate();
  const { t } = useLang();
  const saved = JSON.parse(sessionStorage.getItem('buyForm') || '{}');

  const [form, setForm] = useState({
    land_type: saved.land_type || '',
    preferred_name: saved.preferred_name || '',
    target_area: saved.target_area || '',
    notes: saved.notes || ''
  });
  const [toast, setToast] = useState(null);

  const handleNext = () => {
    if (!form.land_type) {
      return setToast({ message: t('validation.landTypeRequired'), type: 'error' });
    }
    sessionStorage.setItem('buyForm', JSON.stringify({ ...saved, ...form }));
    navigate('/buy-step-2');
  };

  return (
    <main className="buy-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="step-form-container">
        <div className="step-form-header">
          <div>
            <h1>{t('buy.step1Title')}</h1>
            <p>{t('buy.step1Desc')}</p>
          </div>
          <CircularProgress step={1} total={4} />
        </div>

        <div className="step-form-body">
          <div className="buy-field-group">
            <div>
              <label className="buy-field-label">
                {t('buy.desiredType')} <span className="required">*</span>
              </label>
              <div className="buy-select-wrapper">
                <select
                  className="buy-select"
                  value={form.land_type}
                  onChange={(e) => setForm({ ...form, land_type: e.target.value })}
                >
                  <option disabled value="">{t('common.selectLandType')}</option>
                  {LAND_TYPES.map(lt => (
                    <option key={lt.value} value={lt.value}>{t(`common.${lt.key}`)}</option>
                  ))}
                </select>
                <div className="buy-select-icon">
                  <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>expand_more</span>
                </div>
              </div>
            </div>

            <div className="buy-grid-2">
              <div>
                <label className="buy-field-label">{t('buy.preferredName')}</label>
                <input
                  className="buy-input"
                  placeholder={t('buy.preferredNamePh')}
                  value={form.preferred_name}
                  onChange={(e) => setForm({ ...form, preferred_name: e.target.value })}
                />
              </div>
              <div>
                <label className="buy-field-label">{t('buy.targetArea')}</label>
                <input
                  className="buy-input"
                  placeholder={t('buy.targetAreaPh')}
                  value={form.target_area}
                  onChange={(e) => setForm({ ...form, target_area: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="buy-field-label">{t('buy.additionalReq')}</label>
              <textarea
                className="buy-textarea"
                placeholder={t('buy.notesPh')}
                rows={4}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              ></textarea>
            </div>
          </div>

          <div className="tip-box">
            <span className="material-symbols-outlined tip-icon">info</span>
            <div>
              <p className="tip-title">{t('buy.tipTitle')}</p>
              <p className="tip-desc">{t('buy.tipDesc')}</p>
            </div>
          </div>
        </div>

        <div className="step-form-footer end">
          <button className="btn-primary" onClick={handleNext}>
            {t('sell.nextStep')} <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_forward</span>
          </button>
        </div>
      </div>
      <BottomNav active="matches" />
    </main>
  );
};

export default BuyStep1;

