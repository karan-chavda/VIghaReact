// ============================================
// utils/validate.js — Input Validation Helpers
// ============================================
// Simple validation functions (no heavy libraries)
// Used in controllers before processing data

// Check if email format is valid
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Check if a string is not empty
function isNotEmpty(value) {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

// Check minimum length
function hasMinLength(value, min) {
  return String(value).length >= min;
}

// Check if a number is positive
function isPositiveNumber(value) {
  return !isNaN(value) && Number(value) > 0;
}

// Validate registration data
function validateRegister(data) {
  const errors = [];

  if (!isNotEmpty(data.name)) errors.push('Name is required');
  if (!isNotEmpty(data.email)) errors.push('Email is required');
  if (!isValidEmail(data.email)) errors.push('Email format is invalid');
  if (!isNotEmpty(data.password)) errors.push('Password is required');
  if (!hasMinLength(data.password, 6)) errors.push('Password must be at least 6 characters');
  if (!['buyer', 'broker', 'admin'].includes(data.role)) errors.push('Invalid role');

  return errors;
}

// Validate login data
function validateLogin(data) {
  const errors = [];

  if (!isNotEmpty(data.email)) errors.push('Email is required');
  if (!isNotEmpty(data.password)) errors.push('Password is required');

  return errors;
}

// Validate property data
function validateProperty(data) {
  const errors = [];

  if (!isNotEmpty(data.title)) errors.push('Title is required');
  if (!isNotEmpty(data.land_type)) errors.push('Land type is required');
  if (!isNotEmpty(data.location)) errors.push('Location is required');
  if (!isNotEmpty(data.price)) errors.push('Price is required');
  if (!isPositiveNumber(data.price)) errors.push('Price must be a positive number');

  return errors;
}

// Validate buy request data
function validateBuyRequest(data) {
  const errors = [];

  if (!isNotEmpty(data.location)) errors.push('Location is required');
  if (!isNotEmpty(data.budget_min)) errors.push('Minimum budget is required');
  if (!isNotEmpty(data.budget_max)) errors.push('Maximum budget is required');
  if (!isPositiveNumber(data.budget_min)) errors.push('Min budget must be positive');
  if (!isPositiveNumber(data.budget_max)) errors.push('Max budget must be positive');
  if (Number(data.budget_min) > Number(data.budget_max)) {
    errors.push('Min budget cannot be greater than max budget');
  }

  return errors;
}

module.exports = {
  isValidEmail,
  isNotEmpty,
  hasMinLength,
  isPositiveNumber,
  validateRegister,
  validateLogin,
  validateProperty,
  validateBuyRequest
};
