const User = require('../models/User');
const SavedPlace = require('../models/SavedPlace');

// GET /api/users/profile
async function getUserProfile(req, res, next) {
  try {
    const savedCount = await SavedPlace.countDocuments({ userId: req.user._id });
    res.json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        avatar: req.user.avatar,
        reputation: req.user.reputation,
        reportsSubmitted: req.user.reportsSubmitted,
        helpfulContributions: req.user.helpfulContributions,
        notificationsEnabled: req.user.notificationsEnabled,
        savedPlacesCount: savedCount,
      },
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/users/profile
async function updateUserProfile(req, res, next) {
  try {
    const { name, email, avatar, notificationsEnabled } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (name !== undefined) {
      user.name = name.trim();
    }

    if (email !== undefined) {
      const normalized = email.trim().toLowerCase();
      if (normalized !== user.email) {
        const collision = await User.findOne({ email: normalized });
        if (collision) {
          return res.status(409).json({
            success: false,
            message: 'That email address is already in use.',
          });
        }
        user.email = normalized;
      }
    }

    if (avatar !== undefined) {
      user.avatar = avatar;
    }

    if (typeof notificationsEnabled === 'boolean') {
      user.notificationsEnabled = notificationsEnabled;
    }

    await user.save();

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        reputation: user.reputation,
        reportsSubmitted: user.reportsSubmitted,
        helpfulContributions: user.helpfulContributions,
        notificationsEnabled: user.notificationsEnabled,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getUserProfile, updateUserProfile };
