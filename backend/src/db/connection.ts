import mongoose from 'mongoose'
import { MONGO_URI } from '../config/env'

export const connectToDatabase = async () => {
  await mongoose.connect(MONGO_URI)
  return mongoose.connection
}

