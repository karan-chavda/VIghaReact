// ============================================
// controllers/authController.js — Auth Logic
// ============================================
// Handles user registration and login.
// Passwords are hashed with bcrypt (never stored plain).
// JWT token is returned on successful login.

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { validateRegister, validateLogin } = require('../utils/validate');
const { sendWelcomeEmail } = require('../utils/email');
require('dotenv').config();

// ===== REGISTER =====
async function register(req, res) {
  try {
    const { name, email, password, role, phone, agency_name } = req.body;

    // 1. Validate input
    const errors = validateRegister({ name, email, password, role: role || 'buyer' });
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    // 2. Check if email already exists
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // 3. Hash the password (10 salt rounds)
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Insert user into database
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, role, phone, agency_name) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, hashedPassword, role || 'buyer', phone || null, agency_name || null]
    );

    // 5. Create JWT token
    const token = jwt.sign(
      { id: result.insertId, email, role: role || 'buyer' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // 6. Log activity
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [result.insertId, 'USER_REGISTERED', `${name} registered as ${role || 'buyer'}`]
    );

    // 7. Send welcome email (non-blocking)
    sendWelcomeEmail(email, name);

    // 8. Return success
    res.status(201).json({
      message: 'Registration successful!',
      token,
      user: {
        id: result.insertId,
        name,
        email,
        role: role || 'buyer'
      }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
}

// ===== LOGIN =====
async function login(req, res) {
  try {
    const { email, password } = req.body;

    // 1. Validate input
    const errors = validateLogin({ email, password });
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    // 2. Find user by email
    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = users[0];

    // 3. Compare password with hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // 3b. Block deactivated accounts (admin can deactivate users from the panel).
    if (user.is_active === 0) {
      return res.status(403).json({ message: 'Your account has been deactivated. Please contact support.' });
    }

    // 4. Create JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // 5. Return success (do NOT send password back!)
    res.json({
      message: 'Login successful!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
}

// ===== GET CURRENT USER PROFILE =====
async function getProfile(req, res) {
  try {
    const [users] = await pool.query(
      'SELECT id, name, email, role, phone, agency_name, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: users[0] });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

// ===== CHANGE PASSWORD =====
async function changePassword(req, res) {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }
    if (String(new_password).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const [users] = await pool.query('SELECT id, password FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(current_password, users[0].password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [newHash, req.user.id]);

    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'PASSWORD_CHANGED', `User #${req.user.id} changed password`]
    );

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { register, login, getProfile, changePassword };

