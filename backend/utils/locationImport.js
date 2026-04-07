const { pool } = require('../config/db');
const { ensureLocationSchema } = require('../config/locationSchema');
const { fetchAllRecords, cleanText, toInt, isUrbanLocalBody } = require('./lgdClient');

let baseImportPromise = null;
const placeImportPromises = new Map();

async function batchInsert(sql, rows, size = 1000) {
  let inserted = 0;
  for (let i = 0; i < rows.length; i += size) {
    const batch = rows.slice(i, i + size);
    if (batch.length === 0) continue;
    await pool.query(sql, [batch]);
    inserted += batch.length;
  }
  return inserted;
}

async function upsertImportRun(scopeType, scopeCode, source, status, recordsImported, message = null) {
  await pool.query(
    `INSERT INTO location_import_runs
      (scope_type, scope_code, source, status, records_imported, message, finished_at)
     VALUES (?, ?, ?, ?, ?, ?, CASE WHEN ? IN ('success','failed') THEN NOW() ELSE NULL END)
     ON DUPLICATE KEY UPDATE
      source = VALUES(source),
      status = VALUES(status),
      records_imported = VALUES(records_imported),
      message = VALUES(message),
      started_at = IF(VALUES(status) = 'running', NOW(), started_at),
      finished_at = CASE WHEN VALUES(status) IN ('success','failed') THEN NOW() ELSE finished_at END`,
    [scopeType, String(scopeCode), source, status, recordsImported, message, status]
  );
}

async function ensureBaseLocationData() {
  if (!baseImportPromise) {
    baseImportPromise = importBaseLocationData().finally(() => {
      baseImportPromise = null;
    });
  }
  return baseImportPromise;
}

async function importBaseLocationData() {
  await ensureLocationSchema(pool);

  const [[stateCount]] = await pool.query('SELECT COUNT(*) AS count FROM location_states');
  const [[districtCount]] = await pool.query('SELECT COUNT(*) AS count FROM location_districts');
  const [[subdistrictCount]] = await pool.query('SELECT COUNT(*) AS count FROM location_subdistricts');

  if (stateCount.count > 0 && districtCount.count > 0 && subdistrictCount.count > 0) {
    return {
      states: stateCount.count,
      districts: districtCount.count,
      subdistricts: subdistrictCount.count
    };
  }

  await upsertImportRun('base', 'all', 'data.gov.in LGD states/districts/subdistricts', 'running', 0);

  try {
    const states = await fetchAllRecords('states', { pageSize: 5000 });
    const stateRows = states
      .map((r) => [
        toInt(r.state_code),
        cleanText(r.state_name_english),
        cleanText(r.state_name_local),
        cleanText(r.state_census2011_code),
        r.state_or_ut === 'U' ? 'union_territory' : 'state',
        cleanText(r.last_updated)
      ])
      .filter((r) => r[0] && r[1]);

    await batchInsert(
      `INSERT INTO location_states
        (state_code, name, local_name, census_code, category, last_updated)
       VALUES ?
       ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        local_name = VALUES(local_name),
        census_code = VALUES(census_code),
        category = VALUES(category),
        last_updated = VALUES(last_updated)`,
      stateRows
    );

    const districts = await fetchAllRecords('districts', { pageSize: 5000 });
    const districtRows = districts
      .map((r) => [
        toInt(r.district_code),
        toInt(r.state_code),
        cleanText(r.district_name_english),
        cleanText(r.district_name_local),
        cleanText(r.district_census2011_code)
      ])
      .filter((r) => r[0] && r[1] && r[2]);

    await batchInsert(
      `INSERT INTO location_districts
        (district_code, state_code, name, local_name, census_code)
       VALUES ?
       ON DUPLICATE KEY UPDATE
        state_code = VALUES(state_code),
        name = VALUES(name),
        local_name = VALUES(local_name),
        census_code = VALUES(census_code)`,
      districtRows
    );

    const subdistricts = await fetchAllRecords('subdistricts', { pageSize: 5000 });
    const subdistrictRows = subdistricts
      .map((r) => [
        toInt(r.subdistrict_code),
        toInt(r.district_code),
        toInt(r.state_code),
        cleanText(r.subdistrict_name_english),
        cleanText(r.subdistrict_name_local),
        cleanText(r.subdistrict_census2011_code),
        cleanText(r.last_updated)
      ])
      .filter((r) => r[0] && r[1] && r[2] && r[3]);

    await batchInsert(
      `INSERT INTO location_subdistricts
        (subdistrict_code, district_code, state_code, name, local_name, census_code, last_updated)
       VALUES ?
       ON DUPLICATE KEY UPDATE
        district_code = VALUES(district_code),
        state_code = VALUES(state_code),
        name = VALUES(name),
        local_name = VALUES(local_name),
        census_code = VALUES(census_code),
        last_updated = VALUES(last_updated)`,
      subdistrictRows
    );

    const imported = stateRows.length + districtRows.length + subdistrictRows.length;
    await upsertImportRun('base', 'all', 'data.gov.in LGD states/districts/subdistricts', 'success', imported);
    return {
      states: stateRows.length,
      districts: districtRows.length,
      subdistricts: subdistrictRows.length
    };
  } catch (error) {
    await upsertImportRun('base', 'all', 'data.gov.in LGD states/districts/subdistricts', 'failed', 0, error.message);
    throw error;
  }
}

async function ensurePlacesForState(stateCode) {
  const key = String(stateCode);
  if (!placeImportPromises.has(key)) {
    placeImportPromises.set(key, importPlacesForState(stateCode).finally(() => {
      placeImportPromises.delete(key);
    }));
  }
  return placeImportPromises.get(key);
}

async function importPlacesForState(stateCode) {
  await ensureBaseLocationData();

  const [[state]] = await pool.query(
    'SELECT state_code, name FROM location_states WHERE state_code = ?',
    [stateCode]
  );
  if (!state) throw new Error('State not found in LGD location master');

  const [[placeCount]] = await pool.query(
    'SELECT COUNT(*) AS count FROM location_places WHERE state_code = ?',
    [stateCode]
  );
  const [[successRun]] = await pool.query(
    `SELECT id FROM location_import_runs
     WHERE scope_type = 'state_places' AND scope_code = ? AND status = 'success'`,
    [String(stateCode)]
  );
  if (placeCount.count > 0 && successRun) {
    return { places: placeCount.count, skipped: true };
  }

  const source = `data.gov.in LGD villages/local bodies for ${state.name}`;
  await upsertImportRun('state_places', stateCode, source, 'running', 0);

  try {
    const villages = await fetchAllRecords('villages', {
      filters: { stateNameEnglish: state.name },
      pageSize: 10000
    });
    const villageRows = villages
      .map((r) => [
        toInt(r.villageCode),
        'village',
        toInt(r.stateCode),
        toInt(r.districtCode),
        toInt(r.subdistrictCode),
        cleanText(r.villageNameEnglish),
        cleanText(r.villageNameLocal),
        cleanText(r.villageCensus2011Code),
        null,
        null,
        null,
        cleanText(r.data_gov_update_date)
      ])
      .filter((r) => r[0] && r[2] && r[3] && r[4] && r[5]);

    const localBodies = await fetchAllRecords('localBodies', {
      filters: { stateNameEnglish: state.name },
      pageSize: 10000
    });
    const localBodyRows = localBodies
      .filter(isUrbanLocalBody)
      .map((r) => {
        const entityType = cleanText(r.entityType);
        const normalizedEntityType = String(entityType || '').toLowerCase().replace(/[\s_-]/g, '');
        const entityCode = toInt(r.entityCode);
        const districtCode = normalizedEntityType === 'district' ? entityCode : null;
        const subdistrictCode = normalizedEntityType === 'subdistrict' ? entityCode : null;
        return [
          toInt(r.localBodyCode),
          'urban_local_body',
          toInt(r.stateCode),
          districtCode,
          subdistrictCode,
          cleanText(r.localBodyNameEnglish),
          cleanText(r.localBodyNameLocal),
          cleanText(r.localBodyCensus2011Code),
          cleanText(r.localBodyTypeName),
          entityType,
          entityCode,
          cleanText(r.date_updated)
        ];
      })
      .filter((r) => r[0] && r[2] && r[5]);

    const insertSql = `
      INSERT INTO location_places
        (place_code, source_type, state_code, district_code, subdistrict_code, name,
         local_name, census_code, local_body_type, coverage_entity_type,
         coverage_entity_code, last_updated)
      VALUES ?
      ON DUPLICATE KEY UPDATE
        state_code = VALUES(state_code),
        district_code = VALUES(district_code),
        subdistrict_code = VALUES(subdistrict_code),
        name = VALUES(name),
        local_name = VALUES(local_name),
        census_code = VALUES(census_code),
        local_body_type = VALUES(local_body_type),
        coverage_entity_type = VALUES(coverage_entity_type),
        coverage_entity_code = VALUES(coverage_entity_code),
        last_updated = VALUES(last_updated)
    `;

    await batchInsert(insertSql, villageRows, 1000);
    await batchInsert(insertSql, localBodyRows, 1000);

    const imported = villageRows.length + localBodyRows.length;
    await upsertImportRun('state_places', stateCode, source, 'success', imported);
    return { places: imported, skipped: false };
  } catch (error) {
    await upsertImportRun('state_places', stateCode, source, 'failed', 0, error.message);
    throw error;
  }
}

async function importAllLocations() {
  await ensureBaseLocationData();
  const [states] = await pool.query('SELECT state_code FROM location_states ORDER BY name');
  for (const state of states) {
    await ensurePlacesForState(state.state_code);
  }
}

module.exports = {
  ensureBaseLocationData,
  ensurePlacesForState,
  importAllLocations
};
