-- ============================================
-- VIGHA Real Estate - Database Schema
-- ============================================
-- HOW TO USE:
-- Open MySQL Workbench or phpMyAdmin or MySQL CLI
-- Copy-paste this entire file and run it.
-- OR in MySQL CLI: SOURCE path/to/schema.sql;
-- ============================================

CREATE DATABASE IF NOT EXISTS vigha_db;
USE vigha_db;

-- ============================================
-- 1. USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(100) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,  -- bcrypt hash, never plain text
  phone       VARCHAR(20),
  role        ENUM('buyer', 'broker', 'admin') DEFAULT 'buyer',
  agency_name VARCHAR(100),           -- only for brokers
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- 2. PROPERTIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS properties (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(200) NOT NULL,
  description  TEXT,
  land_type    VARCHAR(50) NOT NULL,
  survey_number VARCHAR(50),
  state        VARCHAR(100),
  state_code   INT,
  district     VARCHAR(100),
  district_code INT,
  taluka       VARCHAR(100),
  taluka_code  INT,
  village      VARCHAR(100),
  village_code BIGINT,
  location     VARCHAR(200) NOT NULL,  -- combined location string for matching
  area_value   DECIMAL(10,2),
  area_unit    VARCHAR(20) DEFAULT 'Acre',
  price        DECIMAL(15,2) NOT NULL,
  total_price  DECIMAL(15,2),
  features     TEXT,                    -- comma-separated features
  images       TEXT,                    -- comma-separated /uploads/properties/*.jpg URLs
  status       ENUM('ACTIVE', 'SOLD', 'HIDDEN') DEFAULT 'ACTIVE',
  user_id      INT NOT NULL,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================
-- 3. BUY REQUESTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS buy_requests (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  user_id        INT NOT NULL,
  land_type      VARCHAR(50),
  preferred_name VARCHAR(200),
  target_area    VARCHAR(200),
  state          VARCHAR(100),
  state_code     INT,
  district       VARCHAR(100),
  district_code  INT,
  taluka         VARCHAR(100),
  taluka_code    INT,
  village        VARCHAR(100),
  village_code   BIGINT,
  location       VARCHAR(200) NOT NULL,  -- combined location for matching
  area_unit      VARCHAR(20) DEFAULT 'Acre',
  area_min       DECIMAL(10,2),
  area_max       DECIMAL(10,2),
  budget_min     DECIMAL(15,2) NOT NULL,
  budget_max     DECIMAL(15,2) NOT NULL,
  road_type      VARCHAR(50),
  features       TEXT,
  notes          TEXT,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================
-- 4. MATCHES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS matches (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  property_id  INT NOT NULL,
  request_id   INT NOT NULL,
  match_score  INT DEFAULT 0,   -- score: 0-100
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  FOREIGN KEY (request_id)  REFERENCES buy_requests(id) ON DELETE CASCADE
);

-- ============================================
-- 5. ACTIVITY LOGS TABLE (Admin use)
-- ============================================
CREATE TABLE IF NOT EXISTS activity_logs (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT,
  action     VARCHAR(100) NOT NULL,
  details    TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 6. LGD LOCATION MASTER TABLES
-- ============================================
CREATE TABLE IF NOT EXISTS location_states (
  state_code INT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  local_name VARCHAR(150),
  census_code VARCHAR(20),
  category ENUM('state','union_territory') NOT NULL DEFAULT 'state',
  last_updated VARCHAR(40),
  imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS location_districts (
  district_code INT PRIMARY KEY,
  state_code INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  local_name VARCHAR(150),
  census_code VARCHAR(20),
  imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (state_code) REFERENCES location_states(state_code) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS location_subdistricts (
  subdistrict_code INT PRIMARY KEY,
  district_code INT NOT NULL,
  state_code INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  local_name VARCHAR(150),
  census_code VARCHAR(20),
  last_updated VARCHAR(40),
  imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (district_code) REFERENCES location_districts(district_code) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS location_places (
  place_code BIGINT NOT NULL,
  source_type ENUM('village','urban_local_body') NOT NULL,
  state_code INT NOT NULL,
  district_code INT,
  subdistrict_code INT,
  name VARCHAR(200) NOT NULL,
  local_name VARCHAR(200),
  census_code VARCHAR(40),
  local_body_type VARCHAR(100),
  coverage_entity_type VARCHAR(40),
  coverage_entity_code BIGINT,
  last_updated VARCHAR(40),
  imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (place_code, source_type)
);

CREATE TABLE IF NOT EXISTS location_import_runs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  scope_type VARCHAR(40) NOT NULL,
  scope_code VARCHAR(40) NOT NULL,
  source VARCHAR(255) NOT NULL,
  status ENUM('running','success','failed') NOT NULL,
  records_imported INT NOT NULL DEFAULT 0,
  message TEXT,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  finished_at TIMESTAMP NULL,
  UNIQUE KEY uq_location_import_scope (scope_type, scope_code)
);

-- ============================================
-- DEFAULT ADMIN ACCOUNT
-- ============================================
-- The admin account is NOT inserted here because we cannot embed
-- a real bcrypt hash safely in static SQL.
--
-- Run the following from `vigha/backend/` to create the admin account:
--     node setup.js
-- It generates a fresh bcrypt hash at runtime and inserts the row.
-- Default credentials:  admin@vigha.com / admin123

