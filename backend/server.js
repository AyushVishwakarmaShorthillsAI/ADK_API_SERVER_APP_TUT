const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Validate required environment variables
const requiredEnvVars = ['MONGODB_URI', 'JWT_SECRET', 'ADK_API_URL'];
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error('❌ ERROR: Missing required environment variables:');
  missingEnvVars.forEach(envVar => {
    console.error(`   - ${envVar}`);
  });
  console.error('\n💡 Make sure your .env file is in the backend/ directory and contains all required variables.');
  process.exit(1);
}

// Log environment configuration (without sensitive data)
console.log('✅ Environment variables loaded:');
console.log(`   - PORT: ${process.env.PORT || 3000}`);
console.log(`   - MONGODB_URI: ${process.env.MONGODB_URI ? '✅ Set' : '❌ Missing'}`);
console.log(`   - JWT_SECRET: ${process.env.JWT_SECRET ? '✅ Set (' + process.env.JWT_SECRET.length + ' chars)' : '❌ Missing'}`);
console.log(`   - ADK_API_URL: ${process.env.ADK_API_URL || 'Not set'}`);
console.log('');

// Initialize Express app
const app = express();

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  if (req.body && Object.keys(req.body).length > 0) {
    // Log body but hide sensitive fields
    const safeBody = { ...req.body };
    if (safeBody.password) safeBody.password = '***hidden***';
    console.log(`   Body:`, safeBody);
  }
  next();
});

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/auth', require('./routes/auth'));
app.use('/story', require('./routes/story'));
app.use('/news', require('./routes/news'));

// Health check
app.get('/', (req, res) => {
  res.json({ 
    message: 'ADK Backend API is running!',
    timestamp: new Date().toISOString(),
    env: {
      port: process.env.PORT || 3000,
      nodeEnv: process.env.NODE_ENV || 'development'
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Unhandled Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use((req, res) => {
  console.warn(`⚠️  404 - Route not found: ${req.method} ${req.path}`);
  res.status(404).json({ error: 'Route not found' });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 MongoDB: Connecting...`);
  console.log(`🤖 ADK API URL: ${process.env.ADK_API_URL}`);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('');
});

