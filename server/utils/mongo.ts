import mongoose from 'mongoose'

/**
 * Serverless-safe MongoDB connection.
 *
 * On Vercel each function freezes/thaws between invocations, so connecting once
 * in a startup plugin is unreliable. Instead we cache the connection promise and
 * `await connectMongo()` at the start of every DB operation — cheap once warm,
 * and it re-establishes after a cold start. `bufferCommands:false` makes queries
 * fail fast instead of hanging if the connection isn't ready.
 */

let promise: Promise<typeof mongoose> | null = null

export function connectMongo() {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose)
  if (!promise) {
    const uri = useRuntimeConfig().mongodbUri as string
    if (!uri) {
      throw createError({ statusCode: 500, statusMessage: 'MONGODB_URI is not set (configure it in your environment).' })
    }
    mongoose.set('bufferCommands', false)
    promise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 8000 })
      .catch((err) => {
        promise = null // allow the next request to retry
        throw err
      })
  }
  return promise
}
