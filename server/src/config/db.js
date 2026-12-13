import mongoose from 'mongoose';

let memoryServer = null;

/**
 * Connects to MongoDB using MONGODB_URI if available and reachable,
 * or falls back to an in-memory MongoDB instance (mongodb-memory-server)
 * so the application runs cleanly out-of-the-box without a local daemon.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const forceMemory = process.env.USE_MEMORY_DB === 'true';

  if (uri && !forceMemory) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
      console.log(`MongoDB connected: ${mongoose.connection.host}`);
      return { mode: 'external', uri };
    } catch (err) {
      console.warn(
        `Could not connect to external MongoDB (${err.message}). Falling back to in-memory MongoDB...`
      );
    }
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  console.log(`MongoDB in-memory instance connected: ${memUri}`);
  return { mode: 'memory', uri: memUri };
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
