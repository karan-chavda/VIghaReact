// routes/propertyRoutes.js
const express = require('express');
const router = express.Router();
const {
  addProperty, getAllProperties, getMyProperties,
  searchProperties, updateProperty, deleteProperty,
  uploadPropertyImages, getPropertyById, requestContact
} = require('../controllers/propertyController');
const { verifyToken, isBroker, optionalToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Wrap multer to convert its errors into JSON responses (instead of HTML 500s)
function uploadImagesMiddleware(req, res, next) {
  upload.array('images', 5)(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File too large (max 2 MB per image)' });
    }
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ message: 'Too many files (max 5 per upload)' });
    }
    return res.status(400).json({ message: err.message || 'Upload failed' });
  });
}

// IMPORTANT: more-specific routes (literal paths like /upload, /search, /my)
// must come BEFORE /:id so Express doesn't treat them as a property id.
router.get('/', getAllProperties);
router.get('/search', searchProperties);
router.get('/my', verifyToken, getMyProperties);
router.post('/upload', verifyToken, isBroker, uploadImagesMiddleware, uploadPropertyImages);
router.post('/', verifyToken, isBroker, addProperty);

// Detail + contact request — role-aware
router.get('/:id', optionalToken, getPropertyById);
router.post('/:id/request-contact', verifyToken, requestContact);

router.put('/:id', verifyToken, updateProperty);
router.delete('/:id', verifyToken, deleteProperty);

module.exports = router;

