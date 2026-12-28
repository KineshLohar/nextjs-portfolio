import mongoose from "mongoose";

const MONGO_URI = process.env.MONGO_URI!;

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalCache = globalThis as typeof globalThis & {
  mongoose?: MongooseCache;
};

const cached = (globalCache.mongoose ??= { conn: null, promise: null });

export default async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGO_URI, {
      dbName: "nextjs-portfolio",
      bufferCommands: false,
    });
  }

  cached.conn = await cached.promise;

  return cached.conn;
}