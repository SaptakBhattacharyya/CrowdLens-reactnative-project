const mongoose = require('mongoose');

// Connects Express to MongoDB Atlas using MONGODB_URI from environment variables.
async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.includes('your_mongodb_atlas_connection_string')) {
    console.error('MONGODB_URI is missing or still set to a placeholder in backend/.env.');
    console.error(
      'Please add your MongoDB Atlas connection string to backend/.env before starting the server.'
    );
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
}

module.exports = connectDB;
