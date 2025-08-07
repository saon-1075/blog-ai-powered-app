const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { authenticateUser, optionalAuth } = require('../middleware/auth');
const router = express.Router();

// @route   POST /api/auth/register
// @desc    Register or login user with Firebase token
// @access  Public
router.post('/register', [
  body('idToken').notEmpty().withMessage('Firebase ID token is required'),
  body('displayName').optional().trim().isLength({ min: 2, max: 50 })
    .withMessage('Display name must be between 2 and 50 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { idToken, displayName } = req.body;
    
    // This will be handled by the authenticateUser middleware
    // But for registration, we'll handle it here directly
    const { verifyIdToken } = require('../config/firebase');
    const decodedToken = await verifyIdToken(idToken);
    
    // Check if user already exists
    let user = await User.findByUID(decodedToken.uid);
    
    if (user) {
      // Update last login
      user.lastLoginAt = new Date();
      await user.save();
      
      return res.json({
        message: 'Login successful',
        user: {
          id: user._id,
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          role: user.role,
          isActive: user.isActive
        }
      });
    }

    // Create new user
    user = new User({
      uid: decodedToken.uid,
      email: decodedToken.email,
      displayName: displayName || decodedToken.name || decodedToken.email.split('@')[0],
      photoURL: decodedToken.picture || null,
      lastLoginAt: new Date()
    });

    await user.save();

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user._id,
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        role: user.role,
        isActive: user.isActive
      }
    });

  } catch (error) {
    console.error('Registration error:', error.message);
    res.status(500).json({ 
      message: 'Registration failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', authenticateUser, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-__v')
      .populate('posts', 'title slug status publishedAt');

    res.json({
      user: {
        id: user._id,
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        role: user.role,
        isActive: user.isActive,
        profile: user.profile,
        preferences: user.preferences,
        stats: user.stats,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt
      }
    });
  } catch (error) {
    console.error('Get profile error:', error.message);
    res.status(500).json({ 
      message: 'Failed to get user profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', [
  authenticateUser,
  body('displayName').optional().trim().isLength({ min: 2, max: 50 })
    .withMessage('Display name must be between 2 and 50 characters'),
  body('profile.bio').optional().isLength({ max: 500 })
    .withMessage('Bio must be less than 500 characters'),
  body('profile.website').optional().isURL()
    .withMessage('Website must be a valid URL'),
  body('profile.location').optional().trim().isLength({ max: 100 })
    .withMessage('Location must be less than 100 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { displayName, profile, preferences } = req.body;
    const user = req.user;

    // Update fields
    if (displayName) user.displayName = displayName;
    if (profile) {
      user.profile = { ...user.profile, ...profile };
    }
    if (preferences) {
      user.preferences = { ...user.preferences, ...preferences };
    }

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        role: user.role,
        profile: user.profile,
        preferences: user.preferences
      }
    });

  } catch (error) {
    console.error('Update profile error:', error.message);
    res.status(500).json({ 
      message: 'Failed to update profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user (client-side mainly)
// @access  Private
router.post('/logout', authenticateUser, (req, res) => {
  res.json({ message: 'Logout successful' });
});

// @route   DELETE /api/auth/account
// @desc    Delete user account
// @access  Private
router.delete('/account', authenticateUser, async (req, res) => {
  try {
    const user = req.user;
    
    // Soft delete - deactivate account
    user.isActive = false;
    await user.save();

    res.json({ message: 'Account deactivated successfully' });

  } catch (error) {
    console.error('Delete account error:', error.message);
    res.status(500).json({ 
      message: 'Failed to delete account',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/auth/verify
// @desc    Verify token validity
// @access  Public
router.get('/verify', optionalAuth, (req, res) => {
  if (req.user) {
    res.json({ 
      valid: true,
      user: {
        id: req.user._id,
        uid: req.user.uid,
        email: req.user.email,
        displayName: req.user.displayName,
        role: req.user.role
      }
    });
  } else {
    res.json({ valid: false });
  }
});

module.exports = router;