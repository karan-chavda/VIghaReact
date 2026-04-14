const express = require('express');
const {
  getStates,
  getDistricts,
  getSubdistricts,
  getPlaces
} = require('../controllers/locationController');

const router = express.Router();

router.get('/states', getStates);
router.get('/districts', getDistricts);
router.get('/subdistricts', getSubdistricts);
router.get('/places', getPlaces);

module.exports = router;

