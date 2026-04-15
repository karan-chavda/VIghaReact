import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import CircularProgress from '../components/CircularProgress';
import Toast from '../components/Toast';
import { useLang } from '../context/LanguageContext';
import '../styles/Sell.css';

const LAND_TYPES = [
  { value: 'Agricultural Land', key: 'agricultural' },
  { value: 'Residential Plot',  key: 'residential' },
  { value: 'Commercial',        key: 'commercial' },
  { value: 'Industrial',        key: 'industrial' }
];

const SellStep1 = () => {
  const navigate = useNavigate();
  const { t } = useLang();
  const saved = JSON.parse(sessionStorage.getItem('sellForm') || '{}');

  const [form, setForm] = useState({
    land_type: saved.land_type || 'Agricultural Land',
    title: saved.title || '',
    survey_number: saved.survey_number || '',
    description: saved.description || ''
  });
  const [toast, setToast] = useState(null);

  const handleNext = () => {
    if (!form.title.trim()) {
      return setToast({ message: t('validation.titleRequired'), type: 'error' });
    }
    if (!form.land_type) {
      return setToast({ message: t('validation.landTypeRequired'), type: 'error' });
    }
    sessionStorage.setItem('sellForm', JSON.stringify({ ...saved, ...form }));
    navigate('/sell-step-2');
  };

  return (
    <main className="sell-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="step-form-container">
        <div className="step-form-header">
          <div>
            <h1>{t('sell.step1Title')}</h1>
            <p>{t('sell.step1Desc')}</p>
          </div>
          <CircularProgress step={1} total={4} />
        </div>

        <div className="step-form-body">
          <form className="sell-field-group" onSubmit={(e) => e.preventDefault()}>
            <div className="sell-grid-2">
              <div>
                <label className="sell-field-label">{t('sell.landType')}*</label>
                <select
                  className="sell-select"
                  value={form.land_type}
                  onChange={(e) => setForm({ ...form, land_type: e.target.value })}
                >
                  {LAND_TYPES.map(lt => (
                    <option key={lt.value} value={lt.value}>{t(`common.${lt.key}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="sell-field-label">{t('sell.propertyName')}*</label>
                <input
                  className="sell-input"
                  placeholder={t('sell.titlePh')}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="sell-field-label">{t('sell.surveyNumber')}</label>
              <input
                className="sell-input"
                placeholder={t('sell.surveyPh')}
                value={form.survey_number}
                onChange={(e) => setForm({ ...form, survey_number: e.target.value })}
              />
            </div>
            <div>
              <label className="sell-field-label">{t('sell.description')}</label>
              <textarea
                className="sell-textarea"
                placeholder={t('sell.descriptionPh')}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              ></textarea>
            </div>
          </form>
        </div>

        <div className="step-form-footer end">
          <button className="btn-primary" onClick={handleNext}>
            {t('sell.nextStep')} <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_forward</span>
          </button>
        </div>
      </div>
      <BottomNav active="sell" />
    </main>
  );
};

export default SellStep1;

