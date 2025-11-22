const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    console.log('📊 Connecting to MongoDB...');
    const mongoUri = process.env.MONGODB_URI;
    
    if (!mongoUri) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }

    // Mask password in URI for logging
    const maskedUri = mongoUri.replace(/:[^:@]+@/, ':****@');
    console.log(`   URI: ${maskedUri}`);

    await mongoose.connect(mongoUri);
    console.log('✅ MongoDB Connected Successfully');
    console.log(`   Database: ${mongoose.connection.name}`);
    console.log(`   Host: ${mongoose.connection.host}`);
  } catch (error) {
    console.error('❌ MongoDB Connection Error:');
    console.error(`   ${error.message}`);
    if (error.message.includes('authentication failed')) {
      console.error('   💡 Check your MongoDB username and password');
    } else if (error.message.includes('ENOTFOUND')) {
      console.error('   💡 Check your MongoDB cluster URL');
    } else if (error.message.includes('MONGODB_URI')) {
      console.error('   💡 Make sure MONGODB_URI is set in your .env file');
    }
    console.error('');
    process.exit(1);
  }
};

module.exports = connectDB;

