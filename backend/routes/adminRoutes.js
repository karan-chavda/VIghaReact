// routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const {
  // read
  getAllUsers, getAllProperties, getAdminStats, getActivityLogs,
  // property actions
  hideProperty, unhideProperty, markSold,
  setPropertyStatus, setPropertyFeatured, adminUpdateProperty, adminDeleteProperty,
  // user actions
  changeUserRole, setUserActive, deleteUser,
  // admin profile
  updateAdminProfile,
  // matches view
  getAllMatches
} = require('../controllers/adminController');
const { verifyToken, isAdmin } = require('../middleware/auth');

// Every admin route requires a valid JWT and admin role.
router.use(verifyToken, isAdmin);

// READ
router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.get('/properties', getAllProperties);
router.get('/logs', getActivityLogs);
router.get('/matches', getAllMatches);  // ADDED — every match across the platform

// PROPERTY ACTIONS
router.put('/property/:id/hide',     hideProperty);
router.put('/property/:id/unhide',   unhideProperty);
router.put('/property/:id/sold',     markSold);
router.put('/property/:id/status',   setPropertyStatus);    // approve / reject / generic
router.put('/property/:id/feature',  setPropertyFeatured);  // toggle featured
router.put('/property/:id',          adminUpdateProperty);  // edit fields
router.delete('/property/:id',       adminDeleteProperty);  // delete

// USER ACTIONS
router.put('/user/:id/role',    changeUserRole);
router.put('/user/:id/active',  setUserActive);
router.delete('/user/:id',      deleteUser);

// ADMIN PROFILE
router.put('/profile', updateAdminProfile);

module.exports = router;

