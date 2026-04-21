// ============================================
// controllers/adminController.js — Admin Panel
// ============================================
// All actions write through to the database. No fake toggles, no UI-only state.
// Every mutating action is logged in activity_logs so admin can audit later.

const bcrypt = require('bcrypt');
const { pool } = require('../config/db');

const VALID_ROLES = ['buyer', 'broker', 'admin'];
const VALID_STATUSES = ['PENDING', 'ACTIVE', 'SOLD', 'HIDDEN', 'REJECTED'];

// ===== Helper: log an admin action =====
async function logActivity(adminId, action, details) {
  try {
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [adminId, action, details]
    );
  } catch (e) {
    // logging is best-effort — don't fail the parent request if it errors
    console.error('logActivity error:', e.message);
  }
}

// ============================================
// READ
// ============================================

// GET ALL USERS — includes is_active so admin sees deactivated accounts
async function getAllUsers(req, res) {
  try {
    const [users] = await pool.query(
      `SELECT id, name, email, role, phone, agency_name, is_active, created_at
       FROM users ORDER BY created_at DESC`
    );
    res.json({ users });
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// GET ALL PROPERTIES — includes is_featured + uploader contact
async function getAllProperties(req, res) {
  try {
    const { status, featured } = req.query;
    let query = `SELECT p.*, u.name AS uploaded_by, u.email AS uploader_email,
                        u.phone AS uploader_phone, u.is_active AS uploader_active
                 FROM properties p JOIN users u ON p.user_id = u.id`;
    const params = [];
    const where = [];
    if (status) { where.push('p.status = ?'); params.push(status); }
    if (featured === '1' || featured === 'true') { where.push('p.is_featured = 1'); }
    if (where.length > 0) query += ' WHERE ' + where.join(' AND ');
    query += ' ORDER BY p.is_featured DESC, p.created_at DESC';

    const [properties] = await pool.query(query, params);
    const result = properties.map(p => {
      const diffDays = Math.floor((new Date() - new Date(p.created_at)) / 86400000);
      return { ...p, posted_ago: diffDays < 1 ? 'Today' : `${diffDays} day${diffDays > 1 ? 's' : ''} ago` };
    });
    res.json({ properties: result });
  } catch (error) {
    console.error('Admin get properties error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// GET DASHBOARD STATS
async function getAdminStats(req, res) {
  try {
    const [users]     = await pool.query('SELECT COUNT(*) AS count FROM users');
    const [admins]    = await pool.query("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'");
    const [brokers]   = await pool.query("SELECT COUNT(*) AS count FROM users WHERE role = 'broker'");
    const [buyers]    = await pool.query("SELECT COUNT(*) AS count FROM users WHERE role = 'buyer'");
    const [inactive]  = await pool.query('SELECT COUNT(*) AS count FROM users WHERE is_active = 0');
    const [props]     = await pool.query('SELECT COUNT(*) AS count FROM properties');
    const [active]    = await pool.query("SELECT COUNT(*) AS count FROM properties WHERE status = 'ACTIVE'");
    const [sold]      = await pool.query("SELECT COUNT(*) AS count FROM properties WHERE status = 'SOLD'");
    const [hidden]    = await pool.query("SELECT COUNT(*) AS count FROM properties WHERE status = 'HIDDEN'");
    const [pending]   = await pool.query("SELECT COUNT(*) AS count FROM properties WHERE status = 'PENDING'");
    const [rejected]  = await pool.query("SELECT COUNT(*) AS count FROM properties WHERE status = 'REJECTED'");
    const [featured]  = await pool.query('SELECT COUNT(*) AS count FROM properties WHERE is_featured = 1');
    const [requests]  = await pool.query('SELECT COUNT(*) AS count FROM buy_requests');
    const [matches]   = await pool.query('SELECT COUNT(*) AS count FROM matches');

    res.json({
      stats: {
        totalUsers:        users[0].count,
        totalAdmins:       admins[0].count,
        totalBrokers:      brokers[0].count,
        totalBuyers:       buyers[0].count,
        inactiveUsers:     inactive[0].count,
        totalProperties:   props[0].count,
        activeProperties:  active[0].count,
        soldProperties:    sold[0].count,
        hiddenProperties:  hidden[0].count,
        pendingProperties: pending[0].count,
        rejectedProperties: rejected[0].count,
        featuredProperties: featured[0].count,
        totalRequests:     requests[0].count,
        totalMatches:      matches[0].count
      }
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// GET ALL MATCHES (admin) — every match across the platform, with property + broker + buyer info.
// ADDED: lets the admin verify the matching algorithm is producing real results.
async function getAllMatches(req, res) {
  try {
    const [matches] = await pool.query(`
      SELECT m.id AS match_id, m.match_score, m.created_at AS matched_at,
             p.id AS property_id, p.title, p.location, p.price, p.land_type, p.status,
             ub.name AS broker_name,
             br.id AS request_id, br.budget_min, br.budget_max,
             ubr.name AS buyer_name, ubr.email AS buyer_email
      FROM matches m
      JOIN properties p   ON m.property_id = p.id
      JOIN users ub       ON p.user_id = ub.id
      JOIN buy_requests br ON m.request_id = br.id
      JOIN users ubr      ON br.user_id = ubr.id
      ORDER BY m.match_score DESC, m.created_at DESC
      LIMIT 200
    `);
    res.json({ matches });
  } catch (error) {
    console.error('Admin matches error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// GET ACTIVITY LOGS
async function getActivityLogs(req, res) {
  try {
    const [logs] = await pool.query(`
      SELECT al.*, u.name AS user_name FROM activity_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC LIMIT 100
    `);
    res.json({ logs });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}

// ============================================
// PROPERTY ACTIONS
// ============================================

// HIDE — kept as a convenience alias (UI may call this directly)
async function hideProperty(req, res) {
  try {
    const { id } = req.params;
    await pool.query("UPDATE properties SET status = 'HIDDEN' WHERE id = ?", [id]);
    await logActivity(req.user.id, 'PROPERTY_HIDDEN', `Admin hid property #${id}`);
    res.json({ message: 'Property hidden' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}

async function unhideProperty(req, res) {
  try {
    const { id } = req.params;
    await pool.query("UPDATE properties SET status = 'ACTIVE' WHERE id = ?", [id]);
    await logActivity(req.user.id, 'PROPERTY_UNHIDDEN', `Admin activated property #${id}`);
    res.json({ message: 'Property activated' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}

async function markSold(req, res) {
  try {
    const { id } = req.params;
    await pool.query("UPDATE properties SET status = 'SOLD' WHERE id = ?", [id]);
    await logActivity(req.user.id, 'PROPERTY_SOLD', `Admin marked property #${id} as sold`);
    res.json({ message: 'Property marked as sold' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}

// SET STATUS — generic setter used by the new "Approve / Reject / Set Status" UI.
// Body: { status: 'PENDING' | 'ACTIVE' | 'SOLD' | 'HIDDEN' | 'REJECTED' }
async function setPropertyStatus(req, res) {
  try {
    const { id } = req.params;
    const status = String(req.body?.status || '').toUpperCase();
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Allowed: ${VALID_STATUSES.join(', ')}` });
    }
    const [result] = await pool.query('UPDATE properties SET status = ? WHERE id = ?', [status, id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Property not found' });
    await logActivity(req.user.id, `PROPERTY_${status}`, `Admin set property #${id} status to ${status}`);
    res.json({ message: `Property status set to ${status}` });
  } catch (error) {
    console.error('Set property status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// FEATURE / UNFEATURE — body: { is_featured: 0 | 1 | true | false }
async function setPropertyFeatured(req, res) {
  try {
    const { id } = req.params;
    const flag = req.body?.is_featured ? 1 : 0;
    const [result] = await pool.query('UPDATE properties SET is_featured = ? WHERE id = ?', [flag, id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Property not found' });
    await logActivity(req.user.id, flag ? 'PROPERTY_FEATURED' : 'PROPERTY_UNFEATURED',
      `Admin ${flag ? 'featured' : 'unfeatured'} property #${id}`);
    res.json({ message: flag ? 'Property featured' : 'Property unfeatured', is_featured: flag });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}

// ADMIN EDIT PROPERTY — admin can change title / description / price / status / is_featured
// without going through the broker's PUT /properties/:id ownership check.
async function adminUpdateProperty(req, res) {
  try {
    const { id } = req.params;
    const { title, description, land_type, price, total_price, location, status, is_featured } = req.body;
    const [existing] = await pool.query('SELECT id FROM properties WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Property not found' });

    if (status && !VALID_STATUSES.includes(String(status).toUpperCase())) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    // Build a tolerant UPDATE: only sets the fields that were sent (others stay).
    const fields = [];
    const params = [];
    if (title !== undefined)        { fields.push('title = ?');        params.push(title); }
    if (description !== undefined)  { fields.push('description = ?');  params.push(description); }
    if (land_type !== undefined)    { fields.push('land_type = ?');    params.push(land_type); }
    if (price !== undefined)        { fields.push('price = ?');        params.push(Number(price)); }
    if (total_price !== undefined)  { fields.push('total_price = ?');  params.push(Number(total_price)); }
    if (location !== undefined)     { fields.push('location = ?');     params.push(location); }
    if (status !== undefined)       { fields.push('status = ?');       params.push(String(status).toUpperCase()); }
    if (is_featured !== undefined)  { fields.push('is_featured = ?');  params.push(is_featured ? 1 : 0); }

    if (fields.length === 0) return res.status(400).json({ message: 'No fields to update' });

    params.push(id);
    await pool.query(`UPDATE properties SET ${fields.join(', ')} WHERE id = ?`, params);
    await logActivity(req.user.id, 'PROPERTY_EDITED', `Admin edited property #${id} (${fields.length} field(s))`);
    res.json({ message: 'Property updated' });
  } catch (error) {
    console.error('Admin update property error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// DELETE PROPERTY (admin) — works regardless of owner.
async function adminDeleteProperty(req, res) {
  try {
    const { id } = req.params;
    const [existing] = await pool.query('SELECT id FROM properties WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Property not found' });
    await pool.query('DELETE FROM properties WHERE id = ?', [id]);
    await logActivity(req.user.id, 'PROPERTY_DELETED_ADMIN', `Admin deleted property #${id}`);
    res.json({ message: 'Property deleted' });
  } catch (error) {
    console.error('Admin delete property error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// ============================================
// USER ACTIONS
// ============================================

// CHANGE ROLE — body: { role: 'buyer' | 'broker' | 'admin' }
async function changeUserRole(req, res) {
  try {
    const id = Number(req.params.id);
    const role = String(req.body?.role || '').toLowerCase();
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: `Invalid role. Allowed: ${VALID_ROLES.join(', ')}` });
    }
    if (id === Number(req.user.id) && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot demote your own admin account' });
    }
    const [result] = await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });
    await logActivity(req.user.id, 'USER_ROLE_CHANGED', `Admin changed user #${id} role to ${role}`);
    res.json({ message: 'Role updated', role });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}

// ACTIVATE / DEACTIVATE — body: { is_active: 0 | 1 | true | false }
async function setUserActive(req, res) {
  try {
    const id = Number(req.params.id);
    const flag = req.body?.is_active ? 1 : 0;
    if (id === Number(req.user.id) && flag === 0) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account' });
    }
    const [result] = await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [flag, id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });
    await logActivity(req.user.id, flag ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      `Admin ${flag ? 'activated' : 'deactivated'} user #${id}`);
    res.json({ message: flag ? 'User activated' : 'User deactivated', is_active: flag });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}

// DELETE USER — irreversible. ON DELETE CASCADE removes their properties + requests.
async function deleteUser(req, res) {
  try {
    const id = Number(req.params.id);
    if (id === Number(req.user.id)) {
      return res.status(400).json({ message: 'You cannot delete your own admin account' });
    }
    const [existing] = await pool.query('SELECT id, name FROM users WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'User not found' });
    await pool.query('DELETE FROM users WHERE id = ?', [id]);
    await logActivity(req.user.id, 'USER_DELETED', `Admin deleted user #${id} (${existing[0].name})`);
    res.json({ message: 'User deleted' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// ============================================
// ADMIN PROFILE
// ============================================

// UPDATE OWN ADMIN PROFILE — name / phone / agency_name / email
async function updateAdminProfile(req, res) {
  try {
    const { name, phone, agency_name, email } = req.body;
    const fields = [];
    const params = [];
    if (name !== undefined)        { fields.push('name = ?');        params.push(name); }
    if (phone !== undefined)       { fields.push('phone = ?');       params.push(phone || null); }
    if (agency_name !== undefined) { fields.push('agency_name = ?'); params.push(agency_name || null); }
    if (email !== undefined) {
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRe.test(email)) return res.status(400).json({ message: 'Invalid email format' });
      const [dup] = await pool.query('SELECT id FROM users WHERE email = ? AND id <> ?', [email, req.user.id]);
      if (dup.length > 0) return res.status(400).json({ message: 'Email already in use' });
      fields.push('email = ?');
      params.push(email);
    }
    if (fields.length === 0) return res.status(400).json({ message: 'No fields to update' });

    params.push(req.user.id);
    await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);

    const [updated] = await pool.query(
      'SELECT id, name, email, role, phone, agency_name, is_active, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    await logActivity(req.user.id, 'ADMIN_PROFILE_UPDATED',
      `Admin updated own profile (${fields.length} field(s))`);
    res.json({ message: 'Profile updated', user: updated[0] });
  } catch (error) {
    console.error('Admin profile update error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  // existing
  getAllUsers, getAllProperties, hideProperty, unhideProperty, markSold,
  getAdminStats, getActivityLogs,
  // new
  setPropertyStatus, setPropertyFeatured, adminUpdateProperty, adminDeleteProperty,
  changeUserRole, setUserActive, deleteUser, updateAdminProfile,
  getAllMatches
};

