// routes/matchRoutes.js
const express = require('express');
const router = express.Router();
const { getMyMatches, getMatchStats } = require('../controllers/matchController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, getMyMatches);
router.get('/stats', verifyToken, getMatchStats);

module.exports = router;

