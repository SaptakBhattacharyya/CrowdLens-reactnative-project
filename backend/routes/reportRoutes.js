const express = require('express');
const { body, param } = require('express-validator');
const {
  submitReport,
  getMyReports,
  getPlaceReports,
} = require('../controllers/reportController');
const { CROWD_LEVELS, WAIT_TIME_LABELS } = require('../models/CrowdReport');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/',
  protect,
  [
    body('placeId').isMongoId().withMessage('Valid placeId is required.'),
    body('crowdLevel').isIn(CROWD_LEVELS).withMessage('Invalid crowdLevel.'),
    body('waitingTime').isIn(WAIT_TIME_LABELS).withMessage('Invalid waitingTime option.'),
    validateRequest,
  ],
  submitReport
);

router.get('/my-reports', protect, getMyReports);

router.get(
  '/place/:placeId',
  [param('placeId').isMongoId().withMessage('Invalid placeId format.'), validateRequest],
  getPlaceReports
);

module.exports = router;
