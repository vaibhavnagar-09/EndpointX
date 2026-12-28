import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    // only log host and db name, not the password
    console.log(
      `[EndpointX] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
    );
    return conn;
  } catch (error) {
    console.error(`[EndpointX] MongoDB connection failed: ${error.message}`);
    throw error;
  }
}

export async function disconnectDB() {
  await mongoose.connection.close();
  console.log('[EndpointX] MongoDB connection closed.');
}
