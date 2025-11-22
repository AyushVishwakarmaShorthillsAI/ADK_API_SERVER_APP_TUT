const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Helper function to check JWT_SECRET
const checkJWTSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured in environment variables');
  }
  return process.env.JWT_SECRET;
};

// Sign up
router.post('/signup', async (req, res) => {
  try {
    console.log('📝 Signup request received');
    const { email, password, name } = req.body;

    // Validate required fields
    if (!email || !password || !name) {
      console.warn('⚠️  Signup failed: Missing required fields');
      return res.status(400).json({ 
        error: 'Missing required fields',
        details: 'Email, password, and name are required' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      console.warn(`⚠️  Signup failed: Invalid email format - ${email}`);
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Validate password length
    if (password.length < 6) {
      console.warn('⚠️  Signup failed: Password too short');
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user already exists
    console.log(`🔍 Checking if user exists: ${email}`);
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.warn(`⚠️  Signup failed: User already exists - ${email}`);
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    console.log('🔐 Hashing password...');
    const hashedPassword = await bcrypt.hash(String(password), 10);

    // Create new user
    console.log('👤 Creating new user...');
    const user = new User({
      email,
      password: hashedPassword,
      name
    });

    await user.save();
    console.log(`✅ User created successfully: ${email}`);

    // Check JWT_SECRET before generating token
    const jwtSecret = checkJWTSecret();
    
    // Generate JWT token
    console.log('🎫 Generating JWT token...');
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      jwtSecret,
      { expiresIn: '7d' }
    );

    console.log(`✅ Signup successful for: ${email}`);
    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name
      }
    });
  } catch (error) {
    console.error('❌ Signup error:', error.message);
    console.error('   Stack:', error.stack);
    
    res.status(500).json({ 
      error: 'Server error', 
      details: process.env.NODE_ENV === 'development' ? error.message : 'Failed to create account'
    });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    console.log('🔐 Login request received');
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      console.warn('⚠️  Login failed: Missing required fields');
      return res.status(400).json({ 
        error: 'Missing required fields',
        details: 'Email and password are required' 
      });
    }

    // Find user
    console.log(`🔍 Looking up user: ${email}`);
    const user = await User.findOne({ email });
    if (!user) {
      console.warn(`⚠️  Login failed: User not found - ${email}`);
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Check password
    console.log('🔐 Verifying password...');
    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      console.warn(`⚠️  Login failed: Invalid password for - ${email}`);
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Update last login
    user.lastLogin = Date.now();
    await user.save();

    // Check JWT_SECRET before generating token
    const jwtSecret = checkJWTSecret();
    
    // Generate JWT token
    console.log('🎫 Generating JWT token...');
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      jwtSecret,
      { expiresIn: '7d' }
    );

    console.log(`✅ Login successful for: ${email}`);
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name
      }
    });
  } catch (error) {
    console.error('❌ Login error:', error.message);
    console.error('   Stack:', error.stack);
    
    // Check if it's a JWT_SECRET error
    if (error.message.includes('JWT_SECRET')) {
      console.error('❌ CRITICAL: JWT_SECRET is not set in environment variables!');
      return res.status(500).json({ 
        error: 'Server configuration error',
        details: 'JWT_SECRET is not configured. Please check your .env file.'
      });
    }
    
    res.status(500).json({ 
      error: 'Server error', 
      details: process.env.NODE_ENV === 'development' ? error.message : 'Failed to login'
    });
  }
});

// Get current user
router.get('/me', authMiddleware, async (req, res) => {
  try {
    console.log(`👤 Get user info request for userId: ${req.user.userId}`);
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      console.warn(`⚠️  User not found: ${req.user.userId}`);
      return res.status(404).json({ error: 'User not found' });
    }
    console.log(`✅ User info retrieved: ${user.email}`);
    res.json({ success: true, user });
  } catch (error) {
    console.error('❌ Get user error:', error.message);
    
    res.status(500).json({ 
      error: 'Server error',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Failed to get user info'
    });
  }
});

module.exports = router;

