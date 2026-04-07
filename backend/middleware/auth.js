// ============================================
// middleware/auth.js — Authentication Middleware
// ============================================
// Verifies JWT token from request headers.
// If valid, adds user info to req.user
// If invalid, returns 401 Unauthorized

const jwt = require('jsonwebtoken');
require('dotenv').config();

// Verify token middleware
function verifyToken(req, res, next) {
  // Get token from header: "Bearer <token>"
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  try {
    // Verify and decode the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;  // { id, email, role }
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

// Check if user is admin
function isAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admin only.' });
  }
  next();
}

// Check if user is broker
function isBroker(req, res, next) {
  if (req.user.role !== 'broker' && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Broker only.' });
  }
  next();
}

// Optional token — like verifyToken, but does NOT 401 when no token is sent.
// Sets req.user to the decoded payload if a valid token is present, else null.
// Used by endpoints whose response shape varies by viewer role
// (e.g. property detail hides broker contact unless admin / owner).
function optionalToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    // Bad / expired token → treat as anonymous, don't crash the request.
    req.user = null;
  }
  next();
}

module.exports = { verifyToken, isAdmin, isBroker, optionalToken };
