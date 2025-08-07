const { verifyIdToken } = require('../config/firebase');
const User = require('../models/User');

// Middleware to verify Firebase token and get user
const authenticateUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        message: 'Access denied. No token provided.' 
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    // Verify Firebase token
    const decodedToken = await verifyIdToken(token);
    
    // Find or create user in our database
    let user = await User.findByUID(decodedToken.uid);
    
    if (!user) {
      // Create new user if doesn't exist
      user = new User({
        uid: decodedToken.uid,
        email: decodedToken.email,
        displayName: decodedToken.name || decodedToken.email.split('@')[0],
        photoURL: decodedToken.picture || null,
        lastLoginAt: new Date()
      });
      await user.save();
    } else {
      // Update last login
      user.lastLoginAt = new Date();
      await user.save();
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({ 
        message: 'Account is deactivated. Please contact support.' 
      });
    }

    // Attach user to request
    req.user = user;
    req.firebaseUser = decodedToken;
    
    next();
  } catch (error) {
    console.error('Authentication error:', error.message);
    return res.status(401).json({ 
      message: 'Invalid token.' 
    });
  }
};

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      message: 'Authentication required.' 
    });
  }

  if (!req.user.isAdmin()) {
    return res.status(403).json({ 
      message: 'Admin access required.' 
    });
  }

  next();
};

// Middleware to check if user can moderate
const requireModerator = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      message: 'Authentication required.' 
    });
  }

  if (!req.user.canModerate()) {
    return res.status(403).json({ 
      message: 'Moderator access required.' 
    });
  }

  next();
};

// Optional authentication - doesn't fail if no token
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(); // Continue without user
    }

    const token = authHeader.substring(7);
    const decodedToken = await verifyIdToken(token);
    
    const user = await User.findByUID(decodedToken.uid);
    if (user && user.isActive) {
      req.user = user;
      req.firebaseUser = decodedToken;
    }
    
    next();
  } catch (error) {
    // Continue without user if token is invalid
    next();
  }
};

// Middleware to check resource ownership
const checkOwnership = (resourceField = 'author') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        message: 'Authentication required.' 
      });
    }

    // Admin can access everything
    if (req.user.isAdmin()) {
      return next();
    }

    // Check if user owns the resource
    const resource = req.resource || req.body;
    if (resource && resource[resourceField] && 
        resource[resourceField].toString() === req.user._id.toString()) {
      return next();
    }

    return res.status(403).json({ 
      message: 'Access denied. You can only modify your own resources.' 
    });
  };
};

module.exports = {
  authenticateUser,
  requireAdmin,
  requireModerator,
  optionalAuth,
  checkOwnership
};