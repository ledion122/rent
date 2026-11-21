const mongoose = require('mongoose');

let connecting = null;

/** Connect once and reuse the connection (important on serverless platforms like Vercel). */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connecting) return connecting;

  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is not set');
    return null;
  }

  connecting = mongoose
    .connect(process.env.MONGO_URI)
    .then((conn) => {
      console.log(`MongoDB connected: ${conn.connection.host}`);
      return conn.connection;
    })
    .catch((error) => {
      connecting = null;
      console.error(`MongoDB connection error: ${error.message}`);
      if (!process.env.VERCEL) process.exit(1);
      throw error;
    });

  return connecting;
};

module.exports = connectDB;
