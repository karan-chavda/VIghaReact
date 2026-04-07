// ============================================
// config/db.js — MySQL Database Connection
// ============================================
// This file creates a connection pool to MySQL.
// A pool reuses connections for better performance.

const mysql = require('mysql2/promise');
require('dotenv').config();

// Create a connection pool (better than single connection)
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'vigha_db',
  waitForConnections: true,
  connectionLimit: 10,    // max 10 connections at a time
  queueLimit: 0
});

// Test the connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ MySQL Connected Successfully');
    connection.release();
  } catch (error) {
    console.error('❌ MySQL Connection Failed:', error.message);
    process.exit(1);
  }
}

module.exports = { pool, testConnection };
