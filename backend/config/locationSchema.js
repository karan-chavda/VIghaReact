async function columnExists(db, tableName, columnName) {
  const [rows] = await db.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return rows.length > 0;
}

async function addColumnIfMissing(db, tableName, columnName, definition) {
  if (await columnExists(db, tableName, columnName)) return;
  await db.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
}

async function ensureLocationSchema(db) {
  await db.query(`
    CREATE TABLE IF NOT EXISTS location_states (
      state_code INT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      local_name VARCHAR(150) DEFAULT NULL,
      census_code VARCHAR(20) DEFAULT NULL,
      category ENUM('state','union_territory') NOT NULL DEFAULT 'state',
      last_updated VARCHAR(40) DEFAULT NULL,
      imported_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_location_states_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS location_districts (
      district_code INT PRIMARY KEY,
      state_code INT NOT NULL,
      name VARCHAR(150) NOT NULL,
      local_name VARCHAR(150) DEFAULT NULL,
      census_code VARCHAR(20) DEFAULT NULL,
      imported_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_location_district_state
        FOREIGN KEY (state_code) REFERENCES location_states(state_code)
        ON DELETE CASCADE,
      INDEX idx_location_district_state (state_code, name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS location_subdistricts (
      subdistrict_code INT PRIMARY KEY,
      district_code INT NOT NULL,
      state_code INT NOT NULL,
      name VARCHAR(150) NOT NULL,
      local_name VARCHAR(150) DEFAULT NULL,
      census_code VARCHAR(20) DEFAULT NULL,
      last_updated VARCHAR(40) DEFAULT NULL,
      imported_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_location_subdistrict_district
        FOREIGN KEY (district_code) REFERENCES location_districts(district_code)
        ON DELETE CASCADE,
      INDEX idx_location_subdistrict_district (district_code, name),
      INDEX idx_location_subdistrict_state (state_code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS location_places (
      place_code BIGINT NOT NULL,
      source_type ENUM('village','urban_local_body') NOT NULL,
      state_code INT NOT NULL,
      district_code INT DEFAULT NULL,
      subdistrict_code INT DEFAULT NULL,
      name VARCHAR(200) NOT NULL,
      local_name VARCHAR(200) DEFAULT NULL,
      census_code VARCHAR(40) DEFAULT NULL,
      local_body_type VARCHAR(100) DEFAULT NULL,
      coverage_entity_type VARCHAR(40) DEFAULT NULL,
      coverage_entity_code BIGINT DEFAULT NULL,
      last_updated VARCHAR(40) DEFAULT NULL,
      imported_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (place_code, source_type),
      INDEX idx_location_place_subdistrict (subdistrict_code, name),
      INDEX idx_location_place_district (district_code, name),
      INDEX idx_location_place_state (state_code, name),
      INDEX idx_location_place_coverage (coverage_entity_type, coverage_entity_code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS location_import_runs (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      scope_type VARCHAR(40) NOT NULL,
      scope_code VARCHAR(40) NOT NULL,
      source VARCHAR(255) NOT NULL,
      status ENUM('running','success','failed') NOT NULL,
      records_imported INT NOT NULL DEFAULT 0,
      message TEXT DEFAULT NULL,
      started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      finished_at TIMESTAMP NULL DEFAULT NULL,
      UNIQUE KEY uq_location_import_scope (scope_type, scope_code),
      INDEX idx_location_import_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await addColumnIfMissing(db, 'properties', 'state_code', 'INT DEFAULT NULL AFTER state');
  await addColumnIfMissing(db, 'properties', 'district_code', 'INT DEFAULT NULL AFTER district');
  await addColumnIfMissing(db, 'properties', 'taluka_code', 'INT DEFAULT NULL AFTER taluka');
  await addColumnIfMissing(db, 'properties', 'village_code', 'BIGINT DEFAULT NULL AFTER village');

  await addColumnIfMissing(db, 'buy_requests', 'state_code', 'INT DEFAULT NULL AFTER state');
  await addColumnIfMissing(db, 'buy_requests', 'district_code', 'INT DEFAULT NULL AFTER district');
  await addColumnIfMissing(db, 'buy_requests', 'taluka_code', 'INT DEFAULT NULL AFTER taluka');
  await addColumnIfMissing(db, 'buy_requests', 'village_code', 'BIGINT DEFAULT NULL AFTER village');
}

module.exports = { ensureLocationSchema };
