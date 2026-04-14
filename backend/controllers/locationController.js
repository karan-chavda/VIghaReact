const { pool } = require('../config/db');
const { ensureBaseLocationData, ensurePlacesForState } = require('../utils/locationImport');

function option(row, type) {
  return {
    code: String(row.code),
    name: row.name,
    localName: row.localName || '',
    type
  };
}

async function getStates(req, res) {
  try {
    await ensureBaseLocationData();
    const [rows] = await pool.query(
      `SELECT state_code AS code, name, local_name AS localName, category
       FROM location_states
       ORDER BY name`
    );
    res.json({ states: rows.map((row) => option(row, 'state')) });
  } catch (error) {
    console.error('Location states error:', error);
    res.status(500).json({ message: 'Unable to load states from LGD location master' });
  }
}

async function getDistricts(req, res) {
  try {
    const stateCode = Number.parseInt(req.query.stateCode, 10);
    if (!stateCode) return res.status(400).json({ message: 'stateCode is required' });

    await ensureBaseLocationData();
    const [rows] = await pool.query(
      `SELECT district_code AS code, name, local_name AS localName
       FROM location_districts
       WHERE state_code = ?
       ORDER BY name`,
      [stateCode]
    );
    res.json({ districts: rows.map((row) => option(row, 'district')) });
  } catch (error) {
    console.error('Location districts error:', error);
    res.status(500).json({ message: 'Unable to load districts from LGD location master' });
  }
}

async function getSubdistricts(req, res) {
  try {
    const districtCode = Number.parseInt(req.query.districtCode, 10);
    if (!districtCode) return res.status(400).json({ message: 'districtCode is required' });

    await ensureBaseLocationData();
    const [rows] = await pool.query(
      `SELECT subdistrict_code AS code, name, local_name AS localName
       FROM location_subdistricts
       WHERE district_code = ?
       ORDER BY name`,
      [districtCode]
    );
    res.json({ subdistricts: rows.map((row) => option(row, 'subdistrict')) });
  } catch (error) {
    console.error('Location subdistricts error:', error);
    res.status(500).json({ message: 'Unable to load taluka/tehsil/mandal data from LGD location master' });
  }
}

async function getPlaces(req, res) {
  try {
    const subDistrictCode = Number.parseInt(req.query.subDistrictCode, 10);
    const search = String(req.query.q || '').trim();
    if (!subDistrictCode) return res.status(400).json({ message: 'subDistrictCode is required' });

    await ensureBaseLocationData();
    const [[subdistrict]] = await pool.query(
      `SELECT state_code, district_code FROM location_subdistricts WHERE subdistrict_code = ?`,
      [subDistrictCode]
    );
    if (!subdistrict) return res.status(404).json({ message: 'Subdistrict not found' });

    await ensurePlacesForState(subdistrict.state_code);

    const params = [subDistrictCode];
    let query = `
      SELECT place_code AS code, source_type AS type, name, local_name AS localName
      FROM location_places
      WHERE subdistrict_code = ?`;

    if (search) {
      query += ' AND name LIKE ?';
      params.push(`%${search}%`);
    }

    query += `
      ORDER BY
        CASE source_type WHEN 'urban_local_body' THEN 0 ELSE 1 END,
        name
      LIMIT 1000`;

    const [rows] = await pool.query(query, params);
    res.json({
      places: rows.map((row) => ({
        code: String(row.code),
        name: row.name,
        localName: row.localName || '',
        type: row.type
      }))
    });
  } catch (error) {
    console.error('Location places error:', error);
    res.status(500).json({ message: 'Unable to load village/town/city data from LGD location master' });
  }
}

module.exports = { getStates, getDistricts, getSubdistricts, getPlaces };

