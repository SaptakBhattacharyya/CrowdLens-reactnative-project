const express = require('express');
const { param } = require('express-validator');
const {
  savePlace,
  getSavedPlaces,
  removeSavedPlace,
} = require('../controllers/savedPlaceController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

const placeIdValidator = [
  param('placeId').isMongoId().withMessage('Invalid placeId format.'),
  validateRequest,
];

router.get('/', protect, getSavedPlaces);
router.post('/:placeId', protect, placeIdValidator, savePlace);
router.delete('/:placeId', protect, placeIdValidator, removeSavedPlace);

module.exports = router;
