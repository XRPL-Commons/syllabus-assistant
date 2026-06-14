import mongoose, { Document, Schema } from 'mongoose'

/**
 * Funnel tracking for the form: one document per "Get started" session.
 * Records the furthest step reached and, on completion, the time taken — so the
 * admin can see how many start vs finish, where people drop off, and how long
 * the form takes.
 */
export interface IFormSession extends Document {
  sessionId: string
  startedAt: Date
  lastStepIndex: number
  lastStepLabel: string
  completed: boolean
  completedAt: Date | null
  durationMs: number | null
}

const FormSessionSchema = new Schema<IFormSession>({
  sessionId: { type: String, required: true, unique: true },
  startedAt: { type: Date, default: Date.now },
  lastStepIndex: { type: Number, default: 0 },
  lastStepLabel: { type: String, default: '' },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: null },
  durationMs: { type: Number, default: null }
}, { timestamps: true })

export const FormSession =
  (mongoose.models.FormSession as mongoose.Model<IFormSession>) ||
  mongoose.model<IFormSession>('FormSession', FormSessionSchema)
