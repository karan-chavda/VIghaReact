// ============================================
// server.js — Main Express Server
// ============================================
// This is the entry point of the backend.
// It sets up Express, middleware, and routes.

const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { testConnection } = require('./config/db');
const { pool } = require('./config/db');
const { ensureLocationSchema } = require('./config/locationSchema');
const { ensureAdminSchema } = require('./config/adminSchema');

// Import routes
const authRoutes = require('./routes/authRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const requestRoutes = require('./routes/requestRoutes');
const matchRoutes = require('./routes/matchRoutes');
const adminRoutes = require('./routes/adminRoutes');
const locationRoutes = require('./routes/locationRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// ===== Middleware =====
app.use(cors());                    // Allow frontend to call backend
app.use(express.json({ limit: '2mb' }));  // Parse JSON request bodies (covers small image strings if ever needed)

// ===== Static: uploaded property photos =====
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ===== Routes =====
app.use('/api/auth', authRoutes);           // /api/auth/register, /api/auth/login, /api/auth/change-password
app.use('/api/properties', propertyRoutes); // /api/properties, /api/properties/upload
app.use('/api/requests', requestRoutes);    // /api/requests
app.use('/api/matches', matchRoutes);       // /api/matches
app.use('/api/admin', adminRoutes);         // /api/admin/*
app.use('/api/locations', locationRoutes);  // /api/locations/states, districts, subdistricts, places

// ===== Health Check =====
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Vigha Backend is running!' });
});

// ===== Friendly responses at root and /api =====
// (so anyone visiting :5000 in a browser sees a helpful page, not "Cannot GET /")
const rootMessage = {
  status: 'OK',
  message: 'Vigha Backend API is running.',
  hint: 'Open the frontend at http://localhost:5173 — this URL only serves the API.',
  health: 'GET /api/health'
};
app.get('/',     (req, res) => res.json(rootMessage));
app.get('/api',  (req, res) => res.json(rootMessage));

// 404 handler for unknown /api/* routes (so unknown paths return JSON, not HTML)
app.use('/api', (req, res) => {
  res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` });
});

// ===== Start Server =====
async function startServer() {
  await testConnection();
  await ensureLocationSchema(pool);
  await ensureAdminSchema(pool);
  app.listen(PORT, () => {
    console.log(`\n🚀 Vigha Backend running on http://localhost:${PORT}`);
    console.log(`📋 Health check: http://localhost:${PORT}/api/health\n`);
  });
}

startServer();



