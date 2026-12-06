import 'dotenv/config'
import mongoose from 'mongoose'

export function connect() {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI before starting the API.')
  return mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
}
