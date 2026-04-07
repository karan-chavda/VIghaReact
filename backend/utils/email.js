// ============================================
// utils/email.js — Email Service (Optional)
// ============================================
// Emails are completely optional.
// If EMAIL_USER is not set, emails are silently skipped.
// To enable: set EMAIL_USER and EMAIL_PASS in .env

const nodemailer = require('nodemailer');
require('dotenv').config();

// Check if email is configured
function isEmailConfigured() {
  return !!(process.env.EMAIL_USER && process.env.EMAIL_PASS &&
    process.env.EMAIL_USER !== '' && process.env.EMAIL_PASS !== '');
}

// Create transporter only if configured
function getTransporter() {
  if (!isEmailConfigured()) return null;
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
}

// Send welcome email after registration
async function sendWelcomeEmail(userEmail, userName) {
  if (!isEmailConfigured()) return; // Skip silently

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from: `"Vigha Real Estate" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: 'Welcome to Vigha! 🏡',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2 style="color: #0f766e;">Welcome to Vigha, ${userName}!</h2>
          <p>Your account has been created successfully.</p>
          <p>You can now browse properties, create buy requests, and find your perfect match.</p>
          <br>
          <p style="color: #666;">— Team Vigha</p>
        </div>
      `
    });
    console.log('📧 Welcome email sent to:', userEmail);
  } catch (error) {
    console.log('⚠️ Email not sent:', error.message);
  }
}

// Send match notification email
async function sendMatchEmail(userEmail, userName, matchCount) {
  if (!isEmailConfigured()) return; // Skip silently

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from: `"Vigha Real Estate" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: `🎯 ${matchCount} New Match(es) Found!`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2 style="color: #0f766e;">Great News, ${userName}!</h2>
          <p>We found <strong>${matchCount}</strong> propert(ies) matching your requirements.</p>
          <p>Login to Vigha to check your matches.</p>
          <br>
          <p style="color: #666;">— Team Vigha</p>
        </div>
      `
    });
  } catch (error) {
    console.log('⚠️ Email not sent:', error.message);
  }
}

module.exports = { sendWelcomeEmail, sendMatchEmail };
