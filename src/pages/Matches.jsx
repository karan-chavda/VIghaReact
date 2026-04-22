import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getMatches } from '../services/api';
import { useLang } from '../context/LanguageContext';
import BottomNav from '../components/BottomNav';
import '../styles/Matches.css';

const getThumbnail = (m) => {
  if (!m?.images) return null;
  const first = String(m.images).split(',').map(s => s.trim()).filter(Boolean)[0];
  return first || null;
};

const Matches = () => {
  const navigate = useNavigate();
  const { t } = useLang();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadMatches();
  }, []);

  const loadMatches = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMatches();
      setMatches(data.matches || []);
    } catch (e) {
      setError(e.message || t('matches.loadError'));
    }
    setLoading(false);
  };

  const getScoreColor = (score) => {
    if (score >= 75) return '#059669';
    if (score >= 50) return '#d97706';
    return '#6b7280';
  };

  return (
    <div className="page-container">
      <main className="matches-main">
        <div className="matches-banner">
          <div className="matches-banner-left">
            <h1 className="matches-banner-title">{t('matches.title')}</h1>
            <p className="matches-banner-desc">{t('matches.desc')}</p>
          </div>
          <div className="matches-counter">
            <span className="matches-counter-label">{t('matches.total')}</span>
            <span className="matches-counter-value">{matches.length}</span>
          </div>
        </div>

        {loading ? (
          <div className="matches-empty-card">
            <p>{t('matches.loading')}</p>
          </div>
        ) : error ? (
          <div className="matches-empty-card">
            <p>{error}</p>
            <button className="matches-create-btn" onClick={loadMatches} style={{ marginTop: '0.5rem' }}>
              {t('common.retry')}
            </button>
          </div>
        ) : matches.length > 0 ? (
          <div className="matches-list">
            {matches.map((match) => {
              const thumb = getThumbnail(match);
              return (
                <div
                  key={match.match_id}
                  className="match-card"
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/property/${match.property_id}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/property/${match.property_id}`); }}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="match-card-header">
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flex: 1 }}>
                      {thumb && (
                        <img
                          src={thumb}
                          alt=""
                          style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '0.5rem', flexShrink: 0 }}
                        />
                      )}
                      <h3 className="match-card-title">{match.title}</h3>
                    </div>
                    <div className="match-score" style={{ color: getScoreColor(match.match_score) }}>
                      {match.match_score}% {t('matches.match')}
                    </div>
                  </div>
                  <div className="match-card-details">
                    <span>📍 {match.location}</span>
                    <span>💰 ₹{Number(match.price).toLocaleString()}</span>
                    <span>🏷️ {match.land_type}</span>
                  </div>
                  <div className="match-card-footer">
                    <span className="match-broker">{t('matches.listedBy')}: {match.broker_name}</span>
                    <span className={`match-status status-${match.status.toLowerCase()}`}>{match.status}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="matches-empty-card">
            <div className="matches-empty-icon">
              <span className="material-symbols-outlined" style={{ fontSize: '3rem' }}>search</span>
            </div>
            <h3 className="matches-empty-title">{t('matches.noMatches')}</h3>
            <p className="matches-empty-desc">{t('matches.noMatchesDesc')}</p>
            <Link to="/buy-step-1" className="matches-create-btn">
              <span className="material-symbols-outlined matches-create-icon" style={{ fontSize: '20px' }}>add</span>
              {t('matches.createRequest')}
            </Link>
          </div>
        )}
      </main>
      <BottomNav active="matches" />
    </div>
  );
};

export default Matches;

