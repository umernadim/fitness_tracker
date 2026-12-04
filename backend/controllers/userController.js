const User = require('../models/User');
const { formatUserResponse } = require('./authController');

/**
 * @desc    Get current user profile
 * @route   GET /api/users/profile
 * @access  Private
 */
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found',
      });
    }

    res.status(200).json({
      success: true,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current user profile
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const {
      name,
      email,
      gender,
      dateOfBirth,
      dob,
      height,
      weight,
      startingWeight,
      targetWeight,
      bodyFat,
      bio,
      avatar,
      profilePicture,
      dailyTracking,
      dailyTargets,
      preferences,
      reminders,
      membership,
    } = req.body;

    // Check if new email is already taken by another user
    if (email && email.toLowerCase().trim() !== user.email) {
      const emailExists = await User.findOne({
        email: email.toLowerCase().trim(),
        _id: { $ne: user._id },
      });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: 'That email address is already in use by another account.',
        });
      }
      user.email = email.toLowerCase().trim();
    }

    if (name) user.name = name.trim();
    if (gender !== undefined) user.gender = gender || null;
    if (dateOfBirth !== undefined || dob !== undefined) {
      const resolvedDob = dateOfBirth !== undefined ? dateOfBirth : dob;
      user.dateOfBirth = resolvedDob || null;
      user.dob = resolvedDob || null;
    }
    if (height !== undefined) {
      user.height = height === '' || height === null ? null : Number(height);
    }
    if (weight !== undefined) {
      const nextWeight = weight === '' || weight === null ? null : Number(weight);
      user.weight = nextWeight;
      if (nextWeight !== null && (user.startingWeight === null || user.startingWeight === undefined)) {
        user.startingWeight = nextWeight;
      }
    }
    if (startingWeight !== undefined) {
      user.startingWeight =
        startingWeight === '' || startingWeight === null ? null : Number(startingWeight);
    }
    if (targetWeight !== undefined) {
      user.targetWeight =
        targetWeight === '' || targetWeight === null ? null : Number(targetWeight);
    }
    if (bodyFat !== undefined) {
      user.bodyFat = bodyFat === '' || bodyFat === null ? null : Number(bodyFat);
    }
    if (bio !== undefined) user.bio = bio ?? '';
    if (avatar !== undefined || profilePicture !== undefined) {
      const nextPhoto = avatar !== undefined ? avatar || null : profilePicture || null;
      user.avatar = nextPhoto;
      user.profilePicture = nextPhoto;
    }
    if (membership) user.membership = membership;

    // Update user-specific daily activity tracking (steps, water, heartRate, sleepMinutes)
    if (dailyTracking) {
      const today = new Date().toISOString().split('T')[0];
      const currentObj = user.dailyTracking?.toObject
        ? user.dailyTracking.toObject()
        : user.dailyTracking || {};
      const base =
        currentObj.date === today
          ? currentObj
          : {
              date: today,
              steps: 0,
              waterMl: 0,
              heartRate: null,
              heartRateHistory: [],
              sleepMinutes: null,
            };

      user.dailyTracking = {
        ...base,
        ...dailyTracking,
        date: dailyTracking.date || today,
      };
    }

    // Update configurable daily targets
    if (dailyTargets) {
      const currentTargets = user.dailyTargets?.toObject
        ? user.dailyTargets.toObject()
        : user.dailyTargets || {};
      user.dailyTargets = {
        ...currentTargets,
        ...dailyTargets,
      };
    }

    // Deep merge or update preferences
    if (preferences) {
      const currentPrefs = user.preferences?.toObject
        ? user.preferences.toObject()
        : user.preferences || {};
      user.preferences = {
        ...currentPrefs,
        ...preferences,
      };
    }

    // Update reminders
    if (reminders) {
      const currentReminders = user.reminders?.toObject
        ? user.reminders.toObject()
        : user.reminders || {};
      user.reminders = {
        ...currentReminders,
        ...reminders,
      };
    }

    const updatedUser = await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: formatUserResponse(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
};
