const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let cachedConnection = null;
let memoryServer = null;

mongoose.set('bufferCommands', false);

const connectDB = async () => {
  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }

  const connectOptions = { serverSelectionTimeoutMS: 5000 };

  const tryConnect = async (uri) => {
    const conn = await mongoose.connect(uri, connectOptions);
    cachedConnection = conn;
    console.log(`MongoDB Database Bound Successfully: ${conn.connection.host}`);
    return conn;
  };

  if (process.env.MONGO_URI) {
    try {
      return await tryConnect(process.env.MONGO_URI);
    } catch (error) {
      console.error(`Primary database connection failure: ${error.message}`);
    }
  }

  if (process.env.NODE_ENV === 'production') {
    console.warn('Warning: Database connection failed. Falling back to in-memory MongoDB in production!');
  }

  try {
    if (!memoryServer) {
      process.env.MONGOMS_DOWNLOAD_DIR = require('os').tmpdir();
      memoryServer = await MongoMemoryServer.create();
      console.warn('Falling back to in-memory MongoDB for local development.');
    }
    const uri = memoryServer.getUri();
    return await tryConnect(uri);
  } catch (memoryError) {
    console.error(`In-memory database initialization failed: ${memoryError.message}`);
    return null;
  }
};

const isDBConnected = () => mongoose.connection.readyState === 1;

module.exports = { connectDB, isDBConnected };
