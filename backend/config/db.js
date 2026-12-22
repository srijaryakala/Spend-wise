import mongoose from 'mongoose'

export default async function connectDB() {
  try {
    const connection = await mongoose.connect(process.env.MONGO_URI)
    console.log(`MongoDB connected: ${connection.connection.host}`)
  } catch (error) {
    console.error(`MongoDB connection failed (${error.name || 'connection error'}). Check MONGO_URI and Atlas network access.`)
    process.exit(1)
  }
}
