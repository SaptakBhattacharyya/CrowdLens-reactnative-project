const express = require('express');
const { body, param } = require('express-validator');
const {
  getPlaces,
  getNearbyPlaces,
  getPlaceById,
  getPlaceCrowd,
  getPlaceHistory,
  getPlacePrediction,
  getPlaceAlternatives,
  createPlace,
  searchExternalPlaces,
} = require('../controllers/placeController');
const { PLACE_CATEGORIES } = require('../models/Place');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

const idValidator = [
  param('id').isMongoId().withMessage('Invalid place ID format.'),
  validateRequest,
];

router.get('/', getPlaces);
router.get('/nearby', getNearbyPlaces);
router.get('/search-external', protect, searchExternalPlaces);
router.post(
  '/',
  protect,
  [
    body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Place name must be at least 2 characters.'),
    body('category').isIn(PLACE_CATEGORIES).withMessage('Please select a valid category.'),
    body('address').trim().isLength({ min: 2, max: 240 }).withMessage('Address or locality is required.'),
    body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required.'),
    body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required.'),
    validateRequest,
  ],
  createPlace
);
router.get('/:id', idValidator, getPlaceById);
router.get('/:id/crowd', idValidator, getPlaceCrowd);
router.get('/:id/history', idValidator, getPlaceHistory);
router.get('/:id/prediction', idValidator, getPlacePrediction);
router.get('/:id/alternatives', idValidator, getPlaceAlternatives);

module.exports = router;
