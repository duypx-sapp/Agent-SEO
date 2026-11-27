import mongoose from "mongoose";

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/agent-seo";
const g = globalThis as unknown as { _mongoose?: Promise<typeof mongoose> };

export function connectDB() {
  if (!g._mongoose) {
    g._mongoose = mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  }
  return g._mongoose;
}
