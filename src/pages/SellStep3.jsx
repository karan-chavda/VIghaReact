import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import CircularProgress from '../components/CircularProgress';
import Toast from '../components/Toast';
import { useLang } from '../context/LanguageContext';
import '../styles/Sell.css';

const UNITS = ['Acre', 'Vigha', 'Guntha'];

const SellStep3 = () => {
  const navigate = useNavigate();
  const { t } = useLang();
  const saved = JSON.parse(sessionStorage.getItem('sellForm') || '{}');

  const [form, setForm] = useState({
    area_unit: saved.area_unit || 'Acre',
    area_value: saved.area_value || '',
    price: saved.price || '',
  });
  const [toast, setToast] = useState(null);

  const totalPrice = form.area_value && form.price
    ? (Number(form.area_value) * Number(form.price))
    : 0;

  const handleNext = () => {
    if (!form.area_value || Number(form.area_value) <= 0) {
      return setToast({ message: t('validation.areaRequired'), type: 'error' });
    }
    if (!form.price || Number(form.price) <= 0) {
      return setToast({ message: t('validation.priceRequired'), type: 'error' });
    }
    sessionStorage.setItem('sellForm', JSON.stringify({
      ...saved, ...form, total_price: totalPrice
    }));
    navigate('/sell-step-4');
  };

  return (
    <main className="sell-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="step-form-container">
        <div className="step-form-header">
          <div>
            <h1>{t('sell.step3Title')}</h1>
          </div>
          <CircularProgress step={3} total={4} />
        </div>

        <div className="step-form-body">
          <div className="sell-table-wrapper">
            <table className="sell-table">
              <thead>
                <tr>
                  <th>{t('sell.unit')}</th>
                  <th>{t('sell.area')}</th>
                  <th>{t('sell.pricePerUnit')}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <select
                      className="sell-select"
                      value={form.area_unit}
                      onChange={(e) => setForm({ ...form, area_unit: e.target.value })}
                    >
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </td>
                  <td>
                    <input
                      className="sell-table-input"
                      placeholder="0.0"
                      type="number"
                      min="0"
                      value={form.area_value}
                      onChange={(e) => setForm({ ...form, area_value: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="sell-table-input"
                      placeholder="₹ 0"
                      type="number"
                      min="0"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="sell-total-banner">
            <div className="sell-total-left">
              <span className="material-symbols-outlined">payments</span>
              <div>
                <p className="sell-total-label">{t('sell.estimatedTotal')}</p>
              </div>
            </div>
            <div className="sell-total-amount">₹ {totalPrice.toLocaleString()}</div>
          </div>
        </div>

        <div className="step-form-footer">
          <button className="btn-secondary" onClick={() => navigate('/sell-step-2')}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_back</span> {t('sell.back')}
          </button>
          <button className="btn-primary" onClick={handleNext}>
            {t('sell.nextStep')} <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_forward</span>
          </button>
        </div>
      </div>
      <BottomNav active="sell" />
    </main>
  );
};

export default SellStep3;

