import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import CircularProgress from '../components/CircularProgress';
import Toast from '../components/Toast';
import { useLang } from '../context/LanguageContext';
import '../styles/Buy.css';

const UNITS = ['Acre', 'Vigha', 'Guntha'];

const BuyStep3 = () => {
  const navigate = useNavigate();
  const { t } = useLang();
  const saved = JSON.parse(sessionStorage.getItem('buyForm') || '{}');

  const [form, setForm] = useState({
    area_unit: saved.area_unit || 'Acre',
    area_min: saved.area_min || '',
    area_max: saved.area_max || '',
    budget_min: saved.budget_min || '',
    budget_max: saved.budget_max || ''
  });
  const [toast, setToast] = useState(null);

  const handleNext = () => {
    const aMin = Number(form.area_min);
    const aMax = Number(form.area_max);
    const bMin = Number(form.budget_min);
    const bMax = Number(form.budget_max);

    if (!form.budget_min || !form.budget_max) {
      return setToast({ message: t('validation.required'), type: 'error' });
    }
    if (bMin <= 0 || bMax <= 0) {
      return setToast({ message: t('validation.positiveNumber'), type: 'error' });
    }
    if (bMin > bMax) {
      return setToast({ message: t('validation.budgetRange'), type: 'error' });
    }
    if (form.area_min && form.area_max && aMin > aMax) {
      return setToast({ message: t('validation.areaRange'), type: 'error' });
    }

    sessionStorage.setItem('buyForm', JSON.stringify({ ...saved, ...form }));
    navigate('/buy-step-4');
  };

  return (
    <main className="buy-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="step-form-container">
        <div className="step-form-header">
          <div>
            <h1>{t('buy.step3Title')}</h1>
            <p>{t('buy.step3Desc')}</p>
          </div>
          <CircularProgress step={3} total={4} />
        </div>

        <div className="step-form-body" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Area Section */}
          <div>
            <div className="buy-section-header">
              <div className="buy-section-icon emerald">
                <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>square_foot</span>
              </div>
              <div>
                <h2 className="buy-section-title">{t('buy.areaNeed')}</h2>
                <p className="buy-section-subtitle">{t('buy.areaSubtitle')}</p>
              </div>
            </div>
            <div className="buy-grid-3">
              <select
                className="buy-area-select"
                value={form.area_unit}
                onChange={(e) => setForm({ ...form, area_unit: e.target.value })}
              >
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
              <input
                className="buy-input"
                placeholder={`${t('buy.areaNeed')} (Min)`}
                type="number"
                min="0"
                value={form.area_min}
                onChange={(e) => setForm({ ...form, area_min: e.target.value })}
              />
              <input
                className="buy-input"
                placeholder={`${t('buy.areaNeed')} (Max)`}
                type="number"
                min="0"
                value={form.area_max}
                onChange={(e) => setForm({ ...form, area_max: e.target.value })}
              />
            </div>
          </div>

          <div className="buy-divider"></div>

          {/* Budget Section */}
          <div>
            <div className="buy-section-header">
              <div className="buy-section-icon blue">
                <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>attach_money</span>
              </div>
              <div>
                <h2 className="buy-section-title">{t('buy.budgetRange')}</h2>
                <p className="buy-section-subtitle">{t('buy.budgetSubtitle')}</p>
              </div>
            </div>
            <div className="buy-grid-2">
              <div className="buy-price-wrapper">
                <span className="buy-price-symbol">₹</span>
                <input
                  className="buy-price-input"
                  placeholder={`${t('buy.budgetRange')} (Min)`}
                  type="number"
                  min="0"
                  value={form.budget_min}
                  onChange={(e) => setForm({ ...form, budget_min: e.target.value })}
                />
              </div>
              <div className="buy-price-wrapper">
                <span className="buy-price-symbol">₹</span>
                <input
                  className="buy-price-input"
                  placeholder={`${t('buy.budgetRange')} (Max)`}
                  type="number"
                  min="0"
                  value={form.budget_max}
                  onChange={(e) => setForm({ ...form, budget_max: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="step-form-footer">
          <button className="btn-secondary" onClick={() => navigate('/buy-step-2')}>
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

export default BuyStep3;

