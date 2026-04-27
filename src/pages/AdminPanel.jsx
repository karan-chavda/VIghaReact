// AdminPanel — full control surface for admin users.
// Every action calls a real API and refreshes the affected list + stats.
// No fake toggles. No UI-only state.

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import {
  // read
  getAdminStats, getAdminUsers, getAdminProperties, getActivityLogs,
  getAdminAllMatches,
  // existing property actions
  hideProperty, unhideProperty, markPropertySold,
  // user actions (new)
  adminChangeUserRole, adminSetUserActive, adminDeleteUser,
  // property actions (new)
  adminSetPropertyStatus, adminSetPropertyFeatured,
  adminUpdateProperty, adminDeleteProperty,
  // own profile
  adminUpdateOwnProfile
} from '../services/api';
import Toast from '../components/Toast';
import BottomNav from '../components/BottomNav';
import '../styles/Admin.css';

const STATUS_KEY_MAP = {
  ACTIVE:   'statusActive',
  SOLD:     'statusSold',
  HIDDEN:   'statusHidden',
  PENDING:  'statusPending',
  REJECTED: 'statusRejected'
};

const PROPERTY_STATUS_OPTIONS = ['ACTIVE', 'SOLD', 'HIDDEN', 'PENDING', 'REJECTED'];
const ROLE_OPTIONS = ['admin', 'broker', 'buyer'];

const AdminPanel = () => {
  const navigate = useNavigate();
  const { user, isAdmin, login } = useAuth();
  const { t } = useLang();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [logs, setLogs] = useState([]);
  const [matches, setMatches] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [featuredFilter, setFeaturedFilter] = useState(false);
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');     // '', 'active', 'inactive'
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState(null);
  const [errors, setErrors] = useState({});
  const [loadingStats, setLoadingStats] = useState(false);

  // Edit-property modal state
  const [editing, setEditing] = useState(null);  // property being edited or null
  const [editForm, setEditForm] = useState({});
  const [editSaving, setEditSaving] = useState(false);

  // Own profile state
  const [profileForm, setProfileForm] = useState({
    name: '', email: '', phone: '', agency_name: ''
  });
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      navigate('/dashboard');
      return;
    }
    loadStats();
  }, [isAdmin]);

  useEffect(() => {
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'properties') loadProperties();
    if (activeTab === 'logs') loadLogs();
    if (activeTab === 'matches') loadMatches();
    if (activeTab === 'profile' && user) {
      setProfileForm({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        agency_name: user.agency_name || ''
      });
    }
  }, [activeTab, user]);

  useEffect(() => {
    if (activeTab === 'properties') loadProperties();
  }, [statusFilter, featuredFilter]);

  const setLoadError = (key, msg) => setErrors(e => ({ ...e, [key]: msg }));
  const clearError = (key) => setErrors(e => { const c = { ...e }; delete c[key]; return c; });
  const ok = (msg) => setToast({ message: msg, type: 'success' });
  const fail = (msg) => setToast({ message: msg, type: 'error' });

  const loadStats = async () => {
    setLoadingStats(true);
    clearError('stats');
    try {
      const data = await getAdminStats();
      setStats(data.stats || {});
    } catch (e) { setLoadError('stats', e.message); }
    setLoadingStats(false);
  };

  const loadUsers = async () => {
    clearError('users');
    try {
      const data = await getAdminUsers();
      setUsers(data.users || []);
    } catch (e) { setLoadError('users', e.message); }
  };

  // MODIFIED — clean call: pass status to backend, apply featured filter client-side.
  const loadProperties = async () => {
    clearError('properties');
    try {
      const data = await getAdminProperties(statusFilter);
      let list = data.properties || [];
      if (featuredFilter) list = list.filter(p => Number(p.is_featured) === 1);
      setProperties(list);
    } catch (e) { setLoadError('properties', e.message); }
  };

  const loadLogs = async () => {
    clearError('logs');
    try {
      const data = await getActivityLogs();
      setLogs(data.logs || []);
    } catch (e) { setLoadError('logs', e.message); }
  };

  // ADDED — admin pulls every match across the platform
  const loadMatches = async () => {
    clearError('matches');
    try {
      const data = await getAdminAllMatches();
      setMatches(data.matches || []);
    } catch (e) { setLoadError('matches', e.message || t('admin.matchesLoadError')); }
  };

  // ===== USER ACTIONS =====
  const handleRoleChange = async (id, newRole) => {
    try {
      await adminChangeUserRole(id, newRole);
      ok(t('admin.toastRoleChanged'));
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role: newRole } : u));
      loadStats();
    } catch (e) { fail(e.message); loadUsers(); }
  };

  const handleToggleActive = async (u) => {
    const next = u.is_active ? 0 : 1;
    try {
      await adminSetUserActive(u.id, next);
      ok(next ? t('admin.toastUserActivated') : t('admin.toastUserDeactivated'));
      setUsers(prev => prev.map(x => x.id === u.id ? { ...x, is_active: next } : x));
      loadStats();
    } catch (e) { fail(e.message); }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(t('admin.confirmDeleteUser') + `\n\n${u.name} (${u.email})`)) return;
    try {
      await adminDeleteUser(u.id);
      ok(t('admin.toastUserDeleted'));
      setUsers(prev => prev.filter(x => x.id !== u.id));
      loadStats();
    } catch (e) { fail(e.message); }
  };

  // ===== PROPERTY ACTIONS =====
  const handleHide = async (id) => {
    try { await hideProperty(id); ok(t('admin.toastHidden')); loadProperties(); loadStats(); }
    catch (e) { fail(e.message); }
  };
  const handleUnhide = async (id) => {
    try { await unhideProperty(id); ok(t('admin.toastActivated')); loadProperties(); loadStats(); }
    catch (e) { fail(e.message); }
  };
  const handleSold = async (id) => {
    try { await markPropertySold(id); ok(t('admin.toastSold')); loadProperties(); loadStats(); }
    catch (e) { fail(e.message); }
  };
  // MODIFIED — friendlier toast (translated status name instead of raw enum)
  const handleStatusChange = async (id, status) => {
    try {
      await adminSetPropertyStatus(id, status);
      ok(t(`admin.${STATUS_KEY_MAP[status] || 'statusActive'}`));
      setProperties(prev => prev.map(p => p.id === id ? { ...p, status } : p));
      loadStats();
    } catch (e) { fail(e.message); loadProperties(); }
  };
  const handleApprove = async (id) => {
    try { await adminSetPropertyStatus(id, 'ACTIVE'); ok(t('admin.toastApproved')); loadProperties(); loadStats(); }
    catch (e) { fail(e.message); }
  };
  const handleReject = async (id) => {
    try { await adminSetPropertyStatus(id, 'REJECTED'); ok(t('admin.toastRejected')); loadProperties(); loadStats(); }
    catch (e) { fail(e.message); }
  };
  const handleToggleFeatured = async (p) => {
    const next = Number(p.is_featured) ? 0 : 1;
    try {
      await adminSetPropertyFeatured(p.id, next);
      ok(next ? t('admin.toastFeatured') : t('admin.toastUnfeatured'));
      setProperties(prev => prev.map(x => x.id === p.id ? { ...x, is_featured: next } : x));
      loadStats();
    } catch (e) { fail(e.message); }
  };
  const handleDeleteProperty = async (p) => {
    if (!window.confirm(t('admin.confirmDeleteProperty') + `\n\n${p.title}`)) return;
    try {
      await adminDeleteProperty(p.id);
      ok(t('admin.toastDeleted'));
      setProperties(prev => prev.filter(x => x.id !== p.id));
      loadStats();
    } catch (e) { fail(e.message); }
  };

  // ===== EDIT PROPERTY MODAL =====
  const openEdit = (p) => {
    setEditing(p);
    setEditForm({
      title: p.title || '',
      description: p.description || '',
      price: p.price || '',
      location: p.location || '',
      status: p.status || 'ACTIVE',
      is_featured: Number(p.is_featured) || 0
    });
  };
  const closeEdit = () => { setEditing(null); setEditForm({}); };
  const saveEdit = async () => {
    if (!editing) return;
    setEditSaving(true);
    try {
      await adminUpdateProperty(editing.id, {
        ...editForm,
        price: Number(editForm.price),
        is_featured: editForm.is_featured ? 1 : 0
      });
      ok(t('admin.toastEdited'));
      closeEdit();
      loadProperties();
      loadStats();
    } catch (e) { fail(e.message); }
    setEditSaving(false);
  };

  // ===== OWN PROFILE =====
  const saveProfile = async () => {
    setProfileSaving(true);
    try {
      const data = await adminUpdateOwnProfile(profileForm);
      ok(t('admin.toastProfileUpdated'));
      // Refresh AuthContext state with updated user (token unchanged)
      if (data.user) {
        const token = localStorage.getItem('vigha_token');
        login(data.user, token);
      }
    } catch (e) { fail(e.message); }
    setProfileSaving(false);
  };

  // ===== FILTERED LISTS =====
  const filteredUsers = users.filter(u => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = !term ||
      u.name.toLowerCase().includes(term) ||
      u.email.toLowerCase().includes(term);
    const matchesRole = !roleFilter || u.role === roleFilter;
    const matchesActive = !activeFilter
      || (activeFilter === 'active' && u.is_active)
      || (activeFilter === 'inactive' && !u.is_active);
    return matchesSearch && matchesRole && matchesActive;
  });

  const filteredProperties = properties.filter(p => {
    const term = searchTerm.toLowerCase();
    return !term
      || p.title.toLowerCase().includes(term)
      || (p.location || '').toLowerCase().includes(term)
      || (p.uploaded_by || '').toLowerCase().includes(term);
  });

  const getTimeAgo = (dateStr) => {
    if (!dateStr) return '—';
    const diff = Math.floor((new Date() - new Date(dateStr)) / 86400000);
    if (diff < 1) return t('admin.today');
    return `${diff}d`;
  };

  const tabs = [
    { id: 'dashboard',  label: t('admin.dashboard') },
    { id: 'users',      label: t('admin.users') },
    { id: 'properties', label: t('admin.properties') },
    { id: 'matches',    label: t('admin.tabMatches') },
    { id: 'logs',       label: t('admin.logs') },
    { id: 'profile',    label: t('admin.tabProfile') }
  ];

  // Quick stats grid configuration
  const statCards = [
    { label: t('admin.totalUsers'),    value: stats.totalUsers || 0,        icon: 'group' },
    { label: t('admin.totalBrokers'),  value: stats.totalBrokers || 0,      icon: 'real_estate_agent' },
    { label: t('admin.totalBuyers'),   value: stats.totalBuyers || 0,       icon: 'person' },
    { label: t('admin.inactiveUsers'), value: stats.inactiveUsers || 0,     icon: 'person_off' },
    { label: t('admin.totalProps'),    value: stats.totalProperties || 0,   icon: 'home' },
    { label: t('admin.active'),        value: stats.activeProperties || 0,  icon: 'check_circle' },
    { label: t('admin.sold'),          value: stats.soldProperties || 0,    icon: 'sell' },
    { label: t('admin.hidden'),        value: stats.hiddenProperties || 0,  icon: 'visibility_off' },
    { label: t('admin.pendingProperties'),  value: stats.pendingProperties || 0,  icon: 'pending' },
    { label: t('admin.rejectedProperties'), value: stats.rejectedProperties || 0, icon: 'block' },
    { label: t('admin.featuredProperties'), value: stats.featuredProperties || 0, icon: 'star' },
    { label: t('admin.totalMatches'),  value: stats.totalMatches || 0,      icon: 'handshake' },
  ];

  return (
    <div className="page-container">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <main className="admin-main">
        {/* Banner */}
        <div className="admin-banner">
          <div>
            <h1 className="admin-banner-title">{t('admin.title')}</h1>
            <p className="admin-banner-desc">{t('admin.desc')}</p>
          </div>
          <span className="material-symbols-outlined" style={{ fontSize: '2rem', opacity: 0.8 }}>admin_panel_settings</span>
        </div>

        {/* Tabs */}
        <div className="admin-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`admin-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => { setActiveTab(tab.id); setSearchTerm(''); }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ===== DASHBOARD ===== */}
        {activeTab === 'dashboard' && (
          <>
            {errors.stats && (
              <div className="admin-section" style={{ textAlign: 'center' }}>
                <p style={{ color: '#dc2626', marginBottom: '0.5rem' }}>{errors.stats}</p>
                <button className="admin-tab" onClick={loadStats}>{t('common.retry')}</button>
              </div>
            )}
            {loadingStats && !errors.stats ? (
              <p className="admin-empty">{t('common.loading')}</p>
            ) : (
              <div className="admin-stats-grid">
                {statCards.map((s, i) => (
                  <div key={i} className="admin-stat-card">
                    <span className="material-symbols-outlined admin-stat-icon">{s.icon}</span>
                    <p className="admin-stat-value">{s.value}</p>
                    <p className="admin-stat-label">{s.label}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ===== USERS ===== */}
        {activeTab === 'users' && (
          <div className="admin-section">
            <div className="admin-filters-row">
              <input
                className="admin-search"
                placeholder={t('admin.searchUsers')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <select
                className="admin-filter-select"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">{t('admin.filterByRole')}</option>
                <option value="admin">{t('admin.roleAdmin')}</option>
                <option value="broker">{t('admin.roleBroker')}</option>
                <option value="buyer">{t('admin.roleBuyer')}</option>
              </select>
              <select
                className="admin-filter-select"
                value={activeFilter}
                onChange={(e) => setActiveFilter(e.target.value)}
              >
                <option value="">{t('admin.filterByActive')}</option>
                <option value="active">{t('admin.showActive')}</option>
                <option value="inactive">{t('admin.showInactive')}</option>
              </select>
            </div>
            {errors.users && (
              <div style={{ textAlign: 'center', padding: '1rem' }}>
                <p style={{ color: '#dc2626', marginBottom: '0.5rem' }}>{errors.users}</p>
                <button className="admin-tab" onClick={loadUsers}>{t('common.retry')}</button>
              </div>
            )}
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t('admin.colId')}</th>
                    <th>{t('admin.colName')}</th>
                    <th>{t('admin.colPhone')}</th>
                    <th>{t('admin.colRole')}</th>
                    <th>{t('admin.colActive')}</th>
                    <th>{t('admin.colActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(u => {
                    const isSelf = Number(u.id) === Number(user?.id);
                    return (
                      <tr key={u.id} style={{ opacity: u.is_active ? 1 : 0.6 }}>
                        <td>{u.id}</td>
                        <td>
                          <div>{u.name}{isSelf && ' ★'}</div>
                          <span className="admin-cell-sub">{u.email}</span>
                        </td>
                        <td>{u.phone || '—'}</td>
                        <td>
                          <select
                            value={u.role}
                            disabled={isSelf}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            className="admin-filter-select"
                            style={{ minWidth: '100px' }}
                          >
                            {ROLE_OPTIONS.map(r => (
                              <option key={r} value={r}>{t(`admin.role${r.charAt(0).toUpperCase()}${r.slice(1)}`)}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <span className={`admin-status-badge ${u.is_active ? 'status-active' : 'status-hidden'}`}>
                            {u.is_active ? t('admin.active') : t('admin.deactivated')}
                          </span>
                          <span className="admin-cell-sub">{getTimeAgo(u.created_at)}</span>
                        </td>
                        <td className="admin-actions">
                          <button
                            className={u.is_active ? 'admin-btn-hide' : 'admin-btn-unhide'}
                            onClick={() => handleToggleActive(u)}
                            disabled={isSelf}
                            title={u.is_active ? t('admin.actionDeactivate') : t('admin.actionActivate')}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                              {u.is_active ? 'person_off' : 'person'}
                            </span>
                          </button>
                          <button
                            className="admin-btn-hide"
                            onClick={() => handleDeleteUser(u)}
                            disabled={isSelf}
                            title={t('admin.actionDelete')}
                            style={{ background: 'rgba(220,38,38,0.1)', color: '#dc2626' }}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>delete</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredUsers.length === 0 && !errors.users && (
                <p className="admin-empty">{t('admin.noUsers')}</p>
              )}
            </div>
          </div>
        )}

        {/* ===== PROPERTIES ===== */}
        {activeTab === 'properties' && (
          <div className="admin-section">
            <div className="admin-filters-row">
              <input
                className="admin-search"
                placeholder={t('admin.searchProps')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <select
                className="admin-filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">{t('admin.allStatus')}</option>
                {PROPERTY_STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{t(`admin.${STATUS_KEY_MAP[s]}`)}</option>
                ))}
              </select>
              <label className="admin-filter-select" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={featuredFilter}
                  onChange={(e) => setFeaturedFilter(e.target.checked)}
                />
                {t('admin.showFeatured')}
              </label>
            </div>
            {errors.properties && (
              <div style={{ textAlign: 'center', padding: '1rem' }}>
                <p style={{ color: '#dc2626', marginBottom: '0.5rem' }}>{errors.properties}</p>
                <button className="admin-tab" onClick={loadProperties}>{t('common.retry')}</button>
              </div>
            )}
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t('admin.colId')}</th>
                    <th>{t('admin.colTitle')}</th>
                    <th>{t('admin.colPrice')}</th>
                    <th>{t('admin.colBy')}</th>
                    <th>{t('admin.colStatus')}</th>
                    <th>{t('admin.colFeatured')}</th>
                    <th>{t('admin.colActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProperties.map(p => (
                    <tr key={p.id}>
                      <td>{p.id}</td>
                      <td>
                        <div>{p.title}</div>
                        <span className="admin-cell-sub">📍 {p.location}</span>
                      </td>
                      <td>₹{Number(p.price).toLocaleString()}</td>
                      <td>{p.uploaded_by}</td>
                      <td>
                        <select
                          value={p.status}
                          onChange={(e) => handleStatusChange(p.id, e.target.value)}
                          className="admin-filter-select"
                          style={{ minWidth: '110px' }}
                        >
                          {PROPERTY_STATUS_OPTIONS.map(s => (
                            <option key={s} value={s}>{t(`admin.${STATUS_KEY_MAP[s]}`)}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button
                          onClick={() => handleToggleFeatured(p)}
                          title={Number(p.is_featured) ? t('admin.actionUnfeature') : t('admin.actionFeature')}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: Number(p.is_featured) ? '#f59e0b' : '#cbd5e1'
                          }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>
                            {Number(p.is_featured) ? 'star' : 'star_border'}
                          </span>
                        </button>
                        <span className="admin-cell-sub">{p.posted_ago}</span>
                      </td>
                      <td className="admin-actions">
                        <button
                          className="admin-btn-unhide"
                          onClick={() => navigate(`/property/${p.id}`)}
                          title={t('detail.viewDetails')}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>open_in_new</span>
                        </button>
                        <button
                          className="admin-btn-unhide"
                          onClick={() => openEdit(p)}
                          title={t('admin.actionEdit')}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>edit</span>
                        </button>
                        {p.status === 'PENDING' && (
                          <button
                            className="admin-btn-sold"
                            onClick={() => handleApprove(p.id)}
                            title={t('admin.actionApprove')}
                            style={{ background: 'rgba(5,150,105,0.1)', color: '#047857' }}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>check</span>
                          </button>
                        )}
                        {p.status !== 'REJECTED' && p.status !== 'SOLD' && (
                          <button
                            className="admin-btn-hide"
                            onClick={() => handleReject(p.id)}
                            title={t('admin.actionReject')}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
                          </button>
                        )}
                        <button
                          className="admin-btn-hide"
                          onClick={() => handleDeleteProperty(p)}
                          title={t('admin.actionDelete')}
                          style={{ background: 'rgba(220,38,38,0.1)', color: '#dc2626' }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredProperties.length === 0 && !errors.properties && (
                <p className="admin-empty">{t('admin.noProps')}</p>
              )}
            </div>
          </div>
        )}

        {/* ===== MATCHES ===== */}
        {/* ADDED — admin sees every match across the platform */}
        {activeTab === 'matches' && (
          <div className="admin-section">
            {errors.matches && (
              <div style={{ textAlign: 'center', padding: '1rem' }}>
                <p style={{ color: '#dc2626', marginBottom: '0.5rem' }}>{errors.matches}</p>
                <button className="admin-tab" onClick={loadMatches}>{t('common.retry')}</button>
              </div>
            )}
            {/* MODIFIED — collapsed 9 columns to 6: Property+Location, Price+Budget, Broker+Buyer */}
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t('admin.colMatch')}</th>
                    <th>{t('admin.colProperty')}</th>
                    <th>{t('admin.colPrice')}</th>
                    <th>{t('admin.colBroker')} / {t('admin.colBuyer')}</th>
                    <th>{t('admin.colStatus')}</th>
                    <th>{t('admin.colActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {matches.map(m => (
                    <tr key={m.match_id}>
                      <td>
                        <strong style={{ color: m.match_score >= 75 ? '#059669' : m.match_score >= 50 ? '#d97706' : '#6b7280' }}>
                          {m.match_score}%
                        </strong>
                      </td>
                      <td>
                        <div>{m.title}</div>
                        <span className="admin-cell-sub">📍 {m.location}</span>
                      </td>
                      <td>
                        <div>₹{Number(m.price).toLocaleString()}</div>
                        <span className="admin-cell-sub">
                          {t('admin.colBudget')}: ₹{Number(m.budget_min).toLocaleString()}–₹{Number(m.budget_max).toLocaleString()}
                        </span>
                      </td>
                      <td>
                        <div>{m.broker_name}</div>
                        <span className="admin-cell-sub">↔ {m.buyer_name}</span>
                      </td>
                      <td>
                        <span className={`admin-status-badge status-${String(m.status).toLowerCase()}`}>
                          {t(`admin.${STATUS_KEY_MAP[m.status] || 'statusActive'}`)}
                        </span>
                      </td>
                      <td className="admin-actions">
                        <button
                          className="admin-btn-unhide"
                          onClick={() => navigate(`/property/${m.property_id}`)}
                          title={t('detail.viewDetails')}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>open_in_new</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {matches.length === 0 && !errors.matches && (
                <p className="admin-empty">{t('admin.noMatches')}</p>
              )}
            </div>
          </div>
        )}

        {/* ===== LOGS ===== */}
        {activeTab === 'logs' && (
          <div className="admin-section">
            {errors.logs && (
              <div style={{ textAlign: 'center', padding: '1rem' }}>
                <p style={{ color: '#dc2626', marginBottom: '0.5rem' }}>{errors.logs}</p>
                <button className="admin-tab" onClick={loadLogs}>{t('common.retry')}</button>
              </div>
            )}
            <div className="admin-logs-list">
              {logs.map(log => (
                <div key={log.id} className="admin-log-item">
                  <div className="admin-log-icon">
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>history</span>
                  </div>
                  <div className="admin-log-content">
                    <p className="admin-log-action">{log.action}</p>
                    <p className="admin-log-detail">{log.details}</p>
                    <p className="admin-log-meta">{log.user_name || 'System'} • {getTimeAgo(log.created_at)}</p>
                  </div>
                </div>
              ))}
              {logs.length === 0 && !errors.logs && (
                <p className="admin-empty">{t('admin.noActivity')}</p>
              )}
            </div>
          </div>
        )}

        {/* ===== MY PROFILE ===== */}
        {activeTab === 'profile' && (
          <div className="admin-section">
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.25rem' }}>
              {t('admin.editProfile')}
            </h2>
            <p style={{ color: 'var(--text-slate-500)', marginBottom: '1rem', fontSize: '0.9rem' }}>
              {t('admin.myProfileDesc')}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '480px' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-slate-500)' }}>{t('admin.name')}</label>
              <input
                className="auth-input"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              />

              <label style={{ fontSize: '0.85rem', color: 'var(--text-slate-500)' }}>{t('admin.email')}</label>
              <input
                className="auth-input"
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              />

              <label style={{ fontSize: '0.85rem', color: 'var(--text-slate-500)' }}>{t('admin.phone')}</label>
              <input
                className="auth-input"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              />

              <label style={{ fontSize: '0.85rem', color: 'var(--text-slate-500)' }}>{t('admin.agency')}</label>
              <input
                className="auth-input"
                value={profileForm.agency_name}
                onChange={(e) => setProfileForm({ ...profileForm, agency_name: e.target.value })}
              />

              <button
                className="btn-primary"
                onClick={saveProfile}
                disabled={profileSaving}
                style={{ marginTop: '0.5rem', alignSelf: 'flex-start' }}
              >
                {profileSaving ? t('admin.saving') : t('admin.save')}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ===== EDIT PROPERTY MODAL ===== */}
      {editing && (
        <div
          onClick={closeEdit}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--bg-white)',
              borderRadius: 'var(--radius-2xl)',
              padding: '1.5rem',
              width: '100%',
              maxWidth: '480px',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>
              {t('admin.editProperty')} #{editing.id}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-slate-500)' }}>{t('admin.colTitle')}</label>
              <input
                className="auth-input"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              />

              <label style={{ fontSize: '0.85rem', color: 'var(--text-slate-500)' }}>{t('detail.description')}</label>
              <textarea
                className="auth-input"
                style={{ minHeight: '80px', fontFamily: 'inherit' }}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />

              <label style={{ fontSize: '0.85rem', color: 'var(--text-slate-500)' }}>{t('admin.colPrice')}</label>
              <input
                className="auth-input"
                type="number"
                value={editForm.price}
                onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
              />

              <label style={{ fontSize: '0.85rem', color: 'var(--text-slate-500)' }}>{t('admin.colLocation')}</label>
              <input
                className="auth-input"
                value={editForm.location}
                onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
              />

              <label style={{ fontSize: '0.85rem', color: 'var(--text-slate-500)' }}>{t('admin.colStatus')}</label>
              <select
                className="auth-input"
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              >
                {PROPERTY_STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{t(`admin.${STATUS_KEY_MAP[s]}`)}</option>
                ))}
              </select>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={!!editForm.is_featured}
                  onChange={(e) => setEditForm({ ...editForm, is_featured: e.target.checked ? 1 : 0 })}
                />
                <span>{t('admin.featured')}</span>
              </label>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button className="btn-secondary" onClick={closeEdit} disabled={editSaving}>
                  {t('admin.cancel')}
                </button>
                <button className="btn-primary" onClick={saveEdit} disabled={editSaving}>
                  {editSaving ? t('admin.saving') : t('admin.save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <BottomNav active="settings" />
    </div>
  );
};

export default AdminPanel;

