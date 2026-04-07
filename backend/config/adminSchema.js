// ============================================
// config/adminSchema.js — idempotent admin-control schema migrations
// ============================================
// Adds the columns + extended status enum needed by the admin panel.
// Called from server.js on boot AND from setup.js, so a `git pull` + restart
// is enough — no manual migration needed.

async function ensureAdminSchema(pool) {
  // 1. users.is_active — admin can deactivate accounts without deleting them
  const [activeCol] = await pool.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'is_active'`
  );
  if (activeCol.length === 0) {
    await pool.query("ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1");
    console.log('✅ adminSchema: added is_active to users');
  }

  // 2. properties.is_featured — admin can highlight premium listings
  const [featCol] = await pool.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'properties' AND COLUMN_NAME = 'is_featured'`
  );
  if (featCol.length === 0) {
    await pool.query("ALTER TABLE properties ADD COLUMN is_featured TINYINT(1) NOT NULL DEFAULT 0");
    console.log('✅ adminSchema: added is_featured to properties');
  }

  // 3. properties.status enum — extend for moderation (PENDING + REJECTED)
  const [statusInfo] = await pool.query(
    `SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'properties' AND COLUMN_NAME = 'status'`
  );
  if (statusInfo.length > 0 && !String(statusInfo[0].COLUMN_TYPE).toUpperCase().includes('REJECTED')) {
    await pool.query(
      "ALTER TABLE properties MODIFY COLUMN status ENUM('PENDING','ACTIVE','SOLD','HIDDEN','REJECTED') NOT NULL DEFAULT 'ACTIVE'"
    );
    console.log('✅ adminSchema: expanded properties.status enum to include PENDING/REJECTED');
  }
}

module.exports = { ensureAdminSchema };
