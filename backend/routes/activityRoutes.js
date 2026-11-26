const express = require('express');
const { getActivitySummary } = require('../controllers/activityController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/summary', protect, getActivitySummary);

module.exports = router;
