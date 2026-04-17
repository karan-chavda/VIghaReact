// ============================================
// controllers/matchController.js — Match Logic
// ============================================

const { pool } = require('../config/db');

// GET MY MATCHES
async function getMyMatches(req, res) {
  try {
    const [matches] = await pool.query(`
      SELECT m.id as match_id, m.match_score, m.created_at as matched_at,
        p.id as property_id, p.title, p.land_type, p.location, p.images, p.price,
        p.area_value, p.area_unit, p.status, p.created_at as property_date,
        p.state_code, p.district_code, p.taluka_code, p.village_code,
        u.name as broker_name,
        br.id as request_id, br.budget_min, br.budget_max, br.location as requested_location,
        br.state_code as requested_state_code,
        br.district_code as requested_district_code,
        br.taluka_code as requested_taluka_code,
        br.village_code as requested_village_code
      FROM matches m
      JOIN properties p ON m.property_id = p.id
      JOIN users u ON p.user_id = u.id
      JOIN buy_requests br ON m.request_id = br.id
      WHERE br.user_id = ?
      ORDER BY m.match_score DESC
    `, [req.user.id]);

    res.json({ matches });
  } catch (error) {
    console.error('Get matches error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// GET DASHBOARD STATS
async function getMatchStats(req, res) {
  try {
    const [props] = await pool.query('SELECT COUNT(*) as count FROM properties WHERE user_id = ?', [req.user.id]);
    const [reqs] = await pool.query('SELECT COUNT(*) as count FROM buy_requests WHERE user_id = ?', [req.user.id]);
    const [mats] = await pool.query(`SELECT COUNT(*) as count FROM matches m JOIN buy_requests br ON m.request_id = br.id WHERE br.user_id = ?`, [req.user.id]);

    res.json({ stats: { properties: props[0].count, requests: reqs[0].count, matches: mats[0].count } });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getMyMatches, getMatchStats };

