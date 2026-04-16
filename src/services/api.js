// ============================================
// src/services/api.js — API Helper
// ============================================
// Centralized fetch wrapper. Defensive against:
//   - server down (no response)
//   - non-JSON responses (Vite proxy 502 HTML, etc.)
//   - empty bodies
// All paths throw `Error` with a human-readable message.

// Base URL — empty because Vite proxy handles /api/* routing.
const API_URL = '/api';

// Get token from localStorage
function getToken() {
  return localStorage.getItem('vigha_token');
}

// Friendly message when the server isn't reachable.
const SERVER_DOWN =
  'Cannot reach the server. Make sure the backend is running on port 5000.';

async function apiCall(endpoint, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };

  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const config = { method, headers };
  if (body && method !== 'GET') {
    config.body = JSON.stringify(body);
  }

  // Step 1: send the request. fetch only throws for network-level failures.
  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, config);
  } catch (e) {
    throw new Error(SERVER_DOWN);
  }

  // Step 2: read the body as text first so we can recover from non-JSON.
  const text = await response.text();

  // Step 3: try to parse JSON. Empty body or proxy error pages → friendly error.
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error(
        `Server returned an invalid response (status ${response.status}). ` +
        'The backend may be restarting — please try again in a moment.'
      );
    }
  } else if (!response.ok) {
    // Empty body + non-OK status → likely the server died mid-request.
    throw new Error(SERVER_DOWN);
  }

  // Step 4: surface the backend's error message if the status is not 2xx.
  if (!response.ok) {
    throw new Error(data.message || `Request failed (status ${response.status})`);
  }

  return data;
}

// ===== AUTH APIs =====
export async function registerUser(userData) {
  return apiCall('/auth/register', 'POST', userData);
}

export async function loginUser(credentials) {
  return apiCall('/auth/login', 'POST', credentials);
}

export async function getProfile() {
  return apiCall('/auth/profile');
}

export async function changePassword(current_password, new_password) {
  return apiCall('/auth/change-password', 'PUT', { current_password, new_password });
}

// ===== PROPERTY APIs =====
export async function getProperties() {
  return apiCall('/properties');
}

export async function getMyProperties() {
  return apiCall('/properties/my');
}

export async function addProperty(propertyData) {
  return apiCall('/properties', 'POST', propertyData);
}

// Property detail (role-aware on the backend — broker contact only included
// for admins or the broker who owns the listing).
export async function getProperty(id) {
  const data = await apiCall(`/properties/${id}`);
  return data.property;
}

// "Request Contact" — used when contact info is hidden. Logs an activity
// entry the admin can review.
export async function requestContact(id) {
  return apiCall(`/properties/${id}/request-contact`, 'POST');
}

// Multipart upload — backend returns { urls: ['/uploads/properties/xxx.jpg', ...] }.
// Built around the same defensive parsing as apiCall().
export async function uploadPropertyImages(files) {
  const formData = new FormData();
  Array.from(files).forEach((f) => formData.append('images', f));

  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  // Do NOT set Content-Type — the browser must set the multipart boundary itself.

  let response;
  try {
    response = await fetch(`${API_URL}/properties/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });
  } catch (e) {
    throw new Error(SERVER_DOWN);
  }

  const text = await response.text();
  let data = {};
  if (text) {
    try { data = JSON.parse(text); }
    catch { throw new Error(`Upload failed (status ${response.status})`); }
  }
  if (!response.ok) throw new Error(data.message || 'Upload failed');
  return data;
}

export async function updateProperty(id, propertyData) {
  return apiCall(`/properties/${id}`, 'PUT', propertyData);
}

export async function deleteProperty(id) {
  return apiCall(`/properties/${id}`, 'DELETE');
}

export async function searchProperties(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.append(key, value);
  });
  return apiCall(`/properties/search?${params.toString()}`);
}

// ===== BUY REQUEST APIs =====
export async function createBuyRequest(requestData) {
  return apiCall('/requests', 'POST', requestData);
}

export async function getMyRequests() {
  return apiCall('/requests');
}

// ===== MATCH APIs =====
export async function getMatches() {
  return apiCall('/matches');
}

export async function getDashboardStats() {
  return apiCall('/matches/stats');
}

// ===== LOCATION MASTER APIs =====
export async function getLocationStates() {
  const data = await apiCall('/locations/states');
  return data.states || [];
}

export async function getLocationDistricts(stateCode) {
  const data = await apiCall(`/locations/districts?stateCode=${encodeURIComponent(stateCode)}`);
  return data.districts || [];
}

export async function getLocationSubdistricts(districtCode) {
  const data = await apiCall(`/locations/subdistricts?districtCode=${encodeURIComponent(districtCode)}`);
  return data.subdistricts || [];
}

export async function getLocationPlaces(subDistrictCode, districtCode, query = '') {
  const params = new URLSearchParams({ subDistrictCode: String(subDistrictCode) });
  if (districtCode) params.append('districtCode', String(districtCode));
  if (query) params.append('q', query);
  const data = await apiCall(`/locations/places?${params.toString()}`);
  return data.places || [];
}

// ===== ADMIN APIs =====
export async function getAdminStats() {
  return apiCall('/admin/stats');
}

export async function getAdminUsers() {
  return apiCall('/admin/users');
}

export async function getAdminProperties(status = '') {
  const query = status ? `?status=${status}` : '';
  return apiCall(`/admin/properties${query}`);
}

export async function hideProperty(id) {
  return apiCall(`/admin/property/${id}/hide`, 'PUT');
}

export async function unhideProperty(id) {
  return apiCall(`/admin/property/${id}/unhide`, 'PUT');
}

export async function markPropertySold(id) {
  return apiCall(`/admin/property/${id}/sold`, 'PUT');
}

export async function getActivityLogs() {
  return apiCall('/admin/logs');
}

// ADDED — admin sees every match across the platform (not just their own)
export async function getAdminAllMatches() {
  return apiCall('/admin/matches');
}

// Admin — user actions
export async function adminChangeUserRole(id, role) {
  return apiCall(`/admin/user/${id}/role`, 'PUT', { role });
}
export async function adminSetUserActive(id, is_active) {
  return apiCall(`/admin/user/${id}/active`, 'PUT', { is_active: is_active ? 1 : 0 });
}
export async function adminDeleteUser(id) {
  return apiCall(`/admin/user/${id}`, 'DELETE');
}

// Admin — property actions
export async function adminSetPropertyStatus(id, status) {
  return apiCall(`/admin/property/${id}/status`, 'PUT', { status });
}
export async function adminSetPropertyFeatured(id, is_featured) {
  return apiCall(`/admin/property/${id}/feature`, 'PUT', { is_featured: is_featured ? 1 : 0 });
}
export async function adminUpdateProperty(id, fields) {
  return apiCall(`/admin/property/${id}`, 'PUT', fields);
}
export async function adminDeleteProperty(id) {
  return apiCall(`/admin/property/${id}`, 'DELETE');
}

// Admin — own profile (admin can change own name/phone/email/agency)
export async function adminUpdateOwnProfile(fields) {
  return apiCall('/admin/profile', 'PUT', fields);
}

