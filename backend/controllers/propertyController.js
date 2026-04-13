// ============================================
// controllers/propertyController.js — Property Logic
// ============================================
// Handles CRUD operations for properties.
// Brokers can add/edit/delete their own properties.
// Everyone can view active properties.

const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');
const { validateProperty } = require('../utils/validate');

// ===== UPLOAD PROPERTY IMAGES =====
// Multer middleware (in routes) saves files to uploads/properties/.
// This handler converts them into URL paths the frontend can render.
async function uploadPropertyImages(req, res) {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ message: 'No files uploaded' });
  }
  const urls = req.files.map(f => `/uploads/properties/${f.filename}`);
  res.json({ urls });
}

// ===== ADD PROPERTY =====
async function addProperty(req, res) {
  try {
    const {
      title, description, land_type, survey_number,
      state, state_code, district, district_code, taluka, taluka_code,
      village, village_code, location,
      area_value, area_unit, price, total_price, features, images
    } = req.body;

    // Validate
    const errors = validateProperty({ title, land_type, location, price });
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    // Insert property
    const [result] = await pool.query(
      `INSERT INTO properties
        (title, description, land_type, survey_number,
         state, state_code, district, district_code, taluka, taluka_code, village, village_code,
         location, area_value, area_unit, price, total_price, features, images, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, description || null, land_type, survey_number || null,
       state || null, state_code || null, district || null, district_code || null,
       taluka || null, taluka_code || null, village || null, village_code || null,
       location, area_value || null, area_unit || 'Acre',
       price, total_price || price, features || null, images || null, req.user.id]
    );

    // Log activity
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'PROPERTY_ADDED', `Property "${title}" listed at ₹${price}`]
    );

    // After adding property, run matching
    await runMatching(result.insertId);

    res.status(201).json({
      message: 'Property added successfully!',
      propertyId: result.insertId
    });

  } catch (error) {
    console.error('Add property error:', error);
    res.status(500).json({ message: 'Server error while adding property' });
  }
}

// ===== GET ALL PROPERTIES =====
async function getAllProperties(req, res) {
  try {
    // Only show ACTIVE properties (hide broker contact info)
    const [properties] = await pool.query(`
      SELECT p.id, p.title, p.description, p.land_type, p.location,
             p.state, p.state_code, p.district, p.district_code,
             p.taluka, p.taluka_code, p.village, p.village_code,
             p.area_value, p.area_unit, p.price, p.total_price,
             p.features, p.status, p.created_at,
             u.name as broker_name
      FROM properties p
      JOIN users u ON p.user_id = u.id
      WHERE p.status = 'ACTIVE'
      ORDER BY p.created_at DESC
    `);

    // Add "posted X days ago" to each property
    const propertiesWithAge = properties.map(p => ({
      ...p,
      posted_ago: getTimeAgo(p.created_at)
    }));

    res.json({ properties: propertiesWithAge });

  } catch (error) {
    console.error('Get properties error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// ===== GET MY PROPERTIES (for broker) =====
async function getMyProperties(req, res) {
  try {
    const [properties] = await pool.query(
      'SELECT * FROM properties WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );

    const propertiesWithAge = properties.map(p => ({
      ...p,
      posted_ago: getTimeAgo(p.created_at)
    }));

    res.json({ properties: propertiesWithAge });

  } catch (error) {
    console.error('Get my properties error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// ===== SEARCH PROPERTIES =====
async function searchProperties(req, res) {
  try {
    const { location, budget_min, budget_max, land_type, area_min, area_max } = req.query;

    let query = `
      SELECT p.id, p.title, p.description, p.land_type, p.location,
             p.state, p.state_code, p.district, p.district_code,
             p.taluka, p.taluka_code, p.village, p.village_code,
             p.area_value, p.area_unit, p.price, p.total_price,
             p.features, p.status, p.created_at,
             u.name as broker_name
      FROM properties p
      JOIN users u ON p.user_id = u.id
      WHERE p.status = 'ACTIVE'
    `;
    const params = [];

    // Add filters dynamically
    if (location) {
      query += ' AND (p.location LIKE ? OR p.village LIKE ? OR p.district LIKE ?)';
      const searchTerm = `%${location}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (budget_min) {
      query += ' AND p.price >= ?';
      params.push(Number(budget_min));
    }

    if (budget_max) {
      query += ' AND p.price <= ?';
      params.push(Number(budget_max));
    }

    if (land_type) {
      query += ' AND p.land_type = ?';
      params.push(land_type);
    }

    if (area_min) {
      query += ' AND p.area_value >= ?';
      params.push(Number(area_min));
    }

    if (area_max) {
      query += ' AND p.area_value <= ?';
      params.push(Number(area_max));
    }

    query += ' ORDER BY p.created_at DESC';

    const [properties] = await pool.query(query, params);

    const propertiesWithAge = properties.map(p => ({
      ...p,
      posted_ago: getTimeAgo(p.created_at)
    }));

    res.json({ properties: propertiesWithAge });

  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ message: 'Server error during search' });
  }
}

// ===== GET PROPERTY BY ID =====
// Public endpoint, but role-aware via optionalToken middleware.
// Broker email + phone are only included for:
//   - admins
//   - the broker who owns the property
// Everyone else gets `broker_email: null, broker_phone: null, contact_visible: false`
// so the frontend renders "Contact via platform" + "Request Contact".
async function getPropertyById(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid property id' });
    }

    const [rows] = await pool.query(`
      SELECT p.id, p.title, p.description, p.land_type, p.survey_number,
             p.state, p.state_code, p.district, p.district_code,
             p.taluka, p.taluka_code, p.village, p.village_code,
             p.location, p.area_value, p.area_unit,
             p.price, p.total_price, p.features, p.images,
             p.status, p.created_at, p.user_id AS broker_id,
             u.name AS broker_name, u.email AS broker_email,
             u.phone AS broker_phone, u.agency_name AS broker_agency
      FROM properties p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const p = rows[0];

    // Role-based contact visibility (server-enforced) — always a strict boolean.
    const requester = req.user || null;
    const isAdmin = requester?.role === 'admin';
    const isOwner = !!requester && Number(requester.id) === Number(p.broker_id);
    const showContact = Boolean(isAdmin || isOwner);

    res.json({
      property: {
        id: p.id,
        title: p.title,
        description: p.description,
        land_type: p.land_type,
        survey_number: p.survey_number,
        state: p.state,
        district: p.district,
        taluka: p.taluka,
        village: p.village,
        location: p.location,
        area_value: p.area_value,
        area_unit: p.area_unit,
        price: p.price,
        total_price: p.total_price,
        features: p.features,
        images: p.images,
        status: p.status,
        created_at: p.created_at,
        posted_ago: getTimeAgo(p.created_at),
        broker_id: p.broker_id,
        broker_name: p.broker_name,
        broker_agency: p.broker_agency,
        broker_email: showContact ? p.broker_email : null,
        broker_phone: showContact ? p.broker_phone : null,
        contact_visible: showContact
      }
    });
  } catch (error) {
    console.error('Get property by id error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// ===== REQUEST CONTACT =====
// Buyer or non-owner broker asks the platform to put them in touch with the
// listing broker. We log it as an activity entry; admin can review in logs.
async function requestContact(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid property id' });
    }

    const [rows] = await pool.query(
      'SELECT p.id, p.title, p.user_id AS broker_id, u.name AS broker_name FROM properties p JOIN users u ON p.user_id = u.id WHERE p.id = ?',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Property not found' });
    }
    const p = rows[0];

    // The owner shouldn't be requesting contact for their own listing.
    if (Number(p.broker_id) === Number(req.user.id)) {
      return res.status(400).json({ message: 'You cannot request contact for your own property' });
    }

    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [
        req.user.id,
        'CONTACT_REQUESTED',
        `User #${req.user.id} requested contact for property #${id} ("${p.title}") listed by ${p.broker_name}`
      ]
    );

    res.json({ message: 'Contact request sent', ok: true });
  } catch (error) {
    console.error('Request contact error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// ===== UPDATE PROPERTY =====
async function updateProperty(req, res) {
  try {
    const { id } = req.params;
    const {
      title, description, land_type, survey_number,
      state, state_code, district, district_code, taluka, taluka_code,
      village, village_code, location, price, total_price, features, status, images
    } = req.body;

    // Check ownership (only owner or admin can edit)
    const [existing] = await pool.query('SELECT user_id, images FROM properties WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Property not found' });
    }
    if (existing[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only edit your own properties' });
    }

    // If images is undefined, keep existing; if explicitly passed (including ''), use it
    const newImages = images === undefined ? existing[0].images : (images || null);

    await pool.query(
      `UPDATE properties SET title = ?, description = ?, land_type = ?,
       survey_number = ?, state = ?, state_code = ?, district = ?, district_code = ?,
       taluka = ?, taluka_code = ?, village = ?, village_code = ?, location = ?,
       price = ?, total_price = ?, features = ?, images = ?, status = ? WHERE id = ?`,
      [title, description, land_type, survey_number,
       state || null, state_code || null, district || null, district_code || null,
       taluka || null, taluka_code || null, village || null, village_code || null,
       location, price, total_price || price, features, newImages, status || 'ACTIVE', id]
    );

    // Log activity
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'PROPERTY_UPDATED', `Property #${id} updated`]
    );

    res.json({ message: 'Property updated successfully' });

  } catch (error) {
    console.error('Update property error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// ===== DELETE PROPERTY =====
async function deleteProperty(req, res) {
  try {
    const { id } = req.params;

    // Check ownership
    const [existing] = await pool.query('SELECT user_id, images FROM properties WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Property not found' });
    }
    if (existing[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own properties' });
    }

    // Best-effort: delete image files from disk before removing DB row
    if (existing[0].images) {
      const urls = String(existing[0].images).split(',').map(s => s.trim()).filter(Boolean);
      const uploadsRoot = path.join(__dirname, '..', 'uploads');
      for (const url of urls) {
        if (!url.startsWith('/uploads/')) continue;
        const abs = path.join(uploadsRoot, url.replace(/^\/uploads\//, ''));
        fs.unlink(abs, () => {}); // ignore errors
      }
    }

    await pool.query('DELETE FROM properties WHERE id = ?', [id]);

    // Log activity
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'PROPERTY_DELETED', `Property #${id} deleted`]
    );

    res.json({ message: 'Property deleted successfully' });

  } catch (error) {
    console.error('Delete property error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// ===== HELPER: Calculate "time ago" =====
function getTimeAgo(dateString) {
  const now = new Date();
  const created = new Date(dateString);
  const diffMs = now - created;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 30) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) > 1 ? 's' : ''} ago`;
}

// ===== HELPER: Run matching after property added =====
async function runMatching(propertyId) {
  try {
    // Get the newly added property
    const [properties] = await pool.query('SELECT * FROM properties WHERE id = ?', [propertyId]);
    if (properties.length === 0) return;
    const property = properties[0];

    // Find buy requests that match
    const [requests] = await pool.query('SELECT * FROM buy_requests');

    for (const request of requests) {
      let score = 0;

      // Location match (50 points)
      if (property.village_code && request.village_code && Number(property.village_code) === Number(request.village_code)) {
        score += 50;
      } else if (property.taluka_code && request.taluka_code && Number(property.taluka_code) === Number(request.taluka_code)) {
        score += 40;
      } else if (property.district_code && request.district_code && Number(property.district_code) === Number(request.district_code)) {
        score += 30;
      } else if (property.state_code && request.state_code && Number(property.state_code) === Number(request.state_code)) {
        score += 15;
      } else if (property.location && request.location) {
        const propLoc = property.location.toLowerCase();
        const reqLoc = request.location.toLowerCase();
        if (propLoc.includes(reqLoc) || reqLoc.includes(propLoc)) {
          score += 50;
        }
      }

      // Budget match (25 points)
      if (property.price >= request.budget_min && property.price <= request.budget_max) {
        score += 25;
      }

      // Land type match (25 points)
      if (property.land_type && request.land_type) {
        if (property.land_type.toLowerCase() === request.land_type.toLowerCase()) {
          score += 25;
        }
      }

      // Only save if score > 0
      if (score > 0) {
        // Check if match already exists
        const [existingMatch] = await pool.query(
          'SELECT id FROM matches WHERE property_id = ? AND request_id = ?',
          [propertyId, request.id]
        );

        if (existingMatch.length === 0) {
          await pool.query(
            'INSERT INTO matches (property_id, request_id, match_score) VALUES (?, ?, ?)',
            [propertyId, request.id, score]
          );
        }
      }
    }
  } catch (error) {
    console.error('Matching error:', error);
  }
}

module.exports = {
  addProperty, getAllProperties, getMyProperties,
  searchProperties, updateProperty, deleteProperty, getTimeAgo,
  uploadPropertyImages, getPropertyById, requestContact
};

