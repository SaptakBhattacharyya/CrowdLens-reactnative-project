const express = require('express');
const { body } = require('express-validator');
const {
  getUserProfile,
  updateUserProfile,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/profile', protect, getUserProfile);

router.put(
  '/profile',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters.'),
    body('email').optional().isEmail().withMessage('Please enter a valid email address.'),
    body('notificationsEnabled').optional().isBoolean().withMessage('notificationsEnabled must be boolean.'),
    validateRequest,
  ],
  updateUserProfile
);

module.exports = router;
