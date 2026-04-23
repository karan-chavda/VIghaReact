// ============================================
// setup.js — Database Setup Script
// ============================================
// Run once to create database + all tables + admin account
//   cd backend
//   node setup.js
// ============================================

const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const { ensureLocationSchema } = require('./config/locationSchema');
require('dotenv').config();

async function setup() {
  console.log('\n🚀 Vigha Database Setup...\n');

  let conn;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      multipleStatements: true
    });
    console.log('✅ Connected to MySQL/MariaDB');
  } catch (err) {
    console.error('❌ Cannot connect to MySQL!');
    console.error('   → Make sure XAMPP MySQL is running');
    console.error('   → Error:', err.message);
    process.exit(1);
  }

  try {
    // Create and select DB
    await conn.query('CREATE DATABASE IF NOT EXISTS vigha_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;');
    await conn.query('USE vigha_db;');
    console.log('✅ Database "vigha_db" ready');

    // Disable FK checks during creation to avoid ordering issues
    await conn.query('SET FOREIGN_KEY_CHECKS = 0;');

    // ---- USERS ----
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name        VARCHAR(100) NOT NULL,
        email       VARCHAR(100) NOT NULL UNIQUE,
        password    VARCHAR(255) NOT NULL,
        phone       VARCHAR(20)  DEFAULT NULL,
        role        ENUM('buyer','broker','admin') NOT NULL DEFAULT 'buyer',
        agency_name VARCHAR(100) DEFAULT NULL,
        created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    console.log('✅ Table: users');

    // ---- PROPERTIES ----
    await conn.query(`
      CREATE TABLE IF NOT EXISTS properties (
        id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        title         VARCHAR(200) NOT NULL,
        description   TEXT         DEFAULT NULL,
        land_type     VARCHAR(50)  NOT NULL,
        survey_number VARCHAR(50)  DEFAULT NULL,
        state         VARCHAR(100) DEFAULT NULL,
        district      VARCHAR(100) DEFAULT NULL,
        taluka        VARCHAR(100) DEFAULT NULL,
        village       VARCHAR(100) DEFAULT NULL,
        location      VARCHAR(255) NOT NULL,
        area_value    DECIMAL(10,2) DEFAULT NULL,
        area_unit     VARCHAR(20)  NOT NULL DEFAULT 'Acre',
        price         DECIMAL(15,2) NOT NULL,
        total_price   DECIMAL(15,2) DEFAULT NULL,
        features      TEXT         DEFAULT NULL,
        images        TEXT         DEFAULT NULL,
        status        ENUM('ACTIVE','SOLD','HIDDEN') NOT NULL DEFAULT 'ACTIVE',
        user_id       INT UNSIGNED NOT NULL,
        created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_prop_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    console.log('✅ Table: properties');

    // Migration: ensure `images` column exists for installs predating this update
    const [imgCols] = await conn.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = 'vigha_db' AND TABLE_NAME = 'properties' AND COLUMN_NAME = 'images'`
    );
    if (imgCols.length === 0) {
      await conn.query('ALTER TABLE properties ADD COLUMN images TEXT DEFAULT NULL AFTER features');
      console.log('✅ Migration: added images column to properties');
    }

    // Migration: admin-control fields
    // users.is_active — admin can deactivate without deleting
    const [activeCol] = await conn.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = 'vigha_db' AND TABLE_NAME = 'users' AND COLUMN_NAME = 'is_active'`
    );
    if (activeCol.length === 0) {
      await conn.query("ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1");
      console.log('✅ Migration: added is_active to users');
    }

    // properties.is_featured — admin can highlight premium listings
    const [featCol] = await conn.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = 'vigha_db' AND TABLE_NAME = 'properties' AND COLUMN_NAME = 'is_featured'`
    );
    if (featCol.length === 0) {
      await conn.query("ALTER TABLE properties ADD COLUMN is_featured TINYINT(1) NOT NULL DEFAULT 0");
      console.log('✅ Migration: added is_featured to properties');
    }

    // properties.status enum — extend to include PENDING + REJECTED for moderation
    const [statusInfo] = await conn.query(
      `SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = 'vigha_db' AND TABLE_NAME = 'properties' AND COLUMN_NAME = 'status'`
    );
    if (statusInfo.length > 0 && !String(statusInfo[0].COLUMN_TYPE).toUpperCase().includes('REJECTED')) {
      await conn.query(
        "ALTER TABLE properties MODIFY COLUMN status ENUM('PENDING','ACTIVE','SOLD','HIDDEN','REJECTED') NOT NULL DEFAULT 'ACTIVE'"
      );
      console.log('✅ Migration: expanded properties.status enum to include PENDING/REJECTED');
    }

    // ---- BUY REQUESTS ----
    await conn.query(`
      CREATE TABLE IF NOT EXISTS buy_requests (
        id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id        INT UNSIGNED NOT NULL,
        land_type      VARCHAR(50)  DEFAULT NULL,
        preferred_name VARCHAR(200) DEFAULT NULL,
        target_area    VARCHAR(200) DEFAULT NULL,
        state          VARCHAR(100) DEFAULT NULL,
        district       VARCHAR(100) DEFAULT NULL,
        taluka         VARCHAR(100) DEFAULT NULL,
        village        VARCHAR(100) DEFAULT NULL,
        location       VARCHAR(255) NOT NULL,
        area_unit      VARCHAR(20)  NOT NULL DEFAULT 'Acre',
        area_min       DECIMAL(10,2) DEFAULT NULL,
        area_max       DECIMAL(10,2) DEFAULT NULL,
        budget_min     DECIMAL(15,2) NOT NULL,
        budget_max     DECIMAL(15,2) NOT NULL,
        road_type      VARCHAR(50)  DEFAULT NULL,
        features       TEXT         DEFAULT NULL,
        notes          TEXT         DEFAULT NULL,
        created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_req_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    console.log('✅ Table: buy_requests');

    // ---- MATCHES ----
    await conn.query(`
      CREATE TABLE IF NOT EXISTS matches (
        id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        property_id INT UNSIGNED NOT NULL,
        request_id  INT UNSIGNED NOT NULL,
        match_score INT          NOT NULL DEFAULT 0,
        created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_match_prop FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
        CONSTRAINT fk_match_req  FOREIGN KEY (request_id)  REFERENCES buy_requests(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    console.log('✅ Table: matches');

    // ---- ACTIVITY LOGS ----
    await conn.query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id    INT UNSIGNED DEFAULT NULL,
        action     VARCHAR(100) NOT NULL,
        details    TEXT         DEFAULT NULL,
        created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_log_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    console.log('✅ Table: activity_logs');

    await ensureLocationSchema(conn);
    console.log('✅ Tables: LGD location master');

    // Re-enable FK checks
    await conn.query('SET FOREIGN_KEY_CHECKS = 1;');

    // ---- ADMIN ACCOUNT ----
    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', ['admin@vigha.com']);
    if (existing.length === 0) {
      const hash = await bcrypt.hash('admin123', 10);
      await conn.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        ['Admin', 'admin@vigha.com', hash, 'admin']
      );
      console.log('✅ Admin account created');
    } else {
      console.log('ℹ️  Admin account already exists');
    }

    console.log('\n✅ Setup complete!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  Admin login:  admin@vigha.com');
    console.log('  Password:     admin123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\nNext: Run  npm run seed  to add test data');
    console.log('Then: Run  npm start    to start server\n');

  } catch (err) {
    await conn.query('SET FOREIGN_KEY_CHECKS = 1;').catch(() => {});
    console.error('❌ Error:', err.message);
    process.exit(1);
  } finally {
    await conn.end();
  }
}

setup();

