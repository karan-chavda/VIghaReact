// ============================================
// controllers/requestController.js — Buy Requests
// ============================================
// Handles creating and viewing buy requests.
// After a request is created, matching runs automatically.

const { pool } = require('../config/db');
const { validateBuyRequest } = require('../utils/validate');
const { sendMatchEmail } = require('../utils/email');

// ===== CREATE BUY REQUEST =====
async function createRequest(req, res) {
  try {
    const {
      land_type, preferred_name, target_area,
      state, state_code, district, district_code, taluka, taluka_code,
      village, village_code, location,
      area_unit, area_min, area_max,
      budget_min, budget_max, road_type, features, notes
    } = req.body;

    // Validate
    const errors = validateBuyRequest({ location, budget_min, budget_max });
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    // Insert request
    const [result] = await pool.query(
      `INSERT INTO buy_requests 
        (user_id, land_type, preferred_name, target_area,
         state, state_code, district, district_code, taluka, taluka_code, village, village_code,
         location, area_unit, area_min, area_max, budget_min, budget_max, road_type, features, notes) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, land_type || null, preferred_name || null, target_area || null,
       state || null, state_code || null, district || null, district_code || null,
       taluka || null, taluka_code || null, village || null, village_code || null,
       location, area_unit || 'Acre', area_min || null, area_max || null,
       budget_min, budget_max, road_type || null, features || null, notes || null]
    );

    // Log activity
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'BUY_REQUEST_CREATED', `Buy request for ${location}, budget ₹${budget_min}-₹${budget_max}`]
    );

    // Run matching for this new request
    const matchCount = await runRequestMatching(result.insertId);

    // Send email if matches found
    if (matchCount > 0) {
      const [users] = await pool.query('SELECT name, email FROM users WHERE id = ?', [req.user.id]);
      if (users.length > 0) {
        sendMatchEmail(users[0].email, users[0].name, matchCount);
      }
    }

    res.status(201).json({
      message: 'Buy request created successfully!',
      requestId: result.insertId,
      matchesFound: matchCount
    });

  } catch (error) {
    console.error('Create request error:', error);
    res.status(500).json({ message: 'Server error while creating request' });
  }
}

// ===== GET MY REQUESTS =====
async function getMyRequests(req, res) {
  try {
    const [requests] = await pool.query(
      'SELECT * FROM buy_requests WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );

    res.json({ requests });

  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// ===== HELPER: Match request against all properties =====
async function runRequestMatching(requestId) {
  try {
    const [requests] = await pool.query('SELECT * FROM buy_requests WHERE id = ?', [requestId]);
    if (requests.length === 0) return 0;
    const request = requests[0];

    // Get all active properties
    const [properties] = await pool.query("SELECT * FROM properties WHERE status = 'ACTIVE'");

    let matchCount = 0;

    for (const property of properties) {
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

      // Save match if score > 0
      if (score > 0) {
        const [existingMatch] = await pool.query(
          'SELECT id FROM matches WHERE property_id = ? AND request_id = ?',
          [property.id, requestId]
        );

        if (existingMatch.length === 0) {
          await pool.query(
            'INSERT INTO matches (property_id, request_id, match_score) VALUES (?, ?, ?)',
            [property.id, requestId, score]
          );
          matchCount++;
        }
      }
    }

    return matchCount;

  } catch (error) {
    console.error('Request matching error:', error);
    return 0;
  }
}

module.exports = { createRequest, getMyRequests };

