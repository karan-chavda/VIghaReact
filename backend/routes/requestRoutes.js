// routes/requestRoutes.js
const express = require('express');
const router = express.Router();
const { createRequest, getMyRequests } = require('../controllers/requestController');
const { verifyToken } = require('../middleware/auth');

router.post('/', verifyToken, createRequest);
router.get('/', verifyToken, getMyRequests);

module.exports = router;

