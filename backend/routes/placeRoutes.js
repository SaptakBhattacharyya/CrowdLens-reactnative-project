const express = require('express');
const { param } = require('express-validator');
const {
  getPlaces,
  getNearbyPlaces,
  getPlaceById,
  getPlaceCrowd,
  getPlaceHistory,
  getPlacePrediction,
  getPlaceAlternatives,
} = require('../controllers/placeController');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

const idValidator = [
  param('id').isMongoId().withMessage('Invalid place ID format.'),
  validateRequest,
];

router.get('/', getPlaces);
router.get('/nearby', getNearbyPlaces);
router.get('/:id', idValidator, getPlaceById);
router.get('/:id/crowd', idValidator, getPlaceCrowd);
router.get('/:id/history', idValidator, getPlaceHistory);
router.get('/:id/prediction', idValidator, getPlacePrediction);
router.get('/:id/alternatives', idValidator, getPlaceAlternatives);

module.exports = router;
