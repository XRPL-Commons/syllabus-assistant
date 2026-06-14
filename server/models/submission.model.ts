import mongoose, { Document, Schema, Types } from 'mongoose'

/** A completed syllabus submission: who, their answers, and the result. */

/** A stored file: its original name + a link (Drive webViewLink, or '' if not stored). */
const FileRefSchema = new Schema({
  name: String,
  link: { type: String, default: '' }
}, { _id: false })

const AuthorSchema = new Schema({
  firstName: String,
  lastName: String,
  name: String,
  university: String,
  github: String,
  researchProfile: String,
  publications: String,
  expertise: { type: [String], default: [] },
  cv: { type: FileRefSchema, default: null }
}, { _id: false })

const SectionSchema = new Schema({
  number: String,
  level: Number,
  text: String
}, { _id: false })

const AnswersSchema = new Schema({
  title: String,
  topics: { type: [String], default: [] },
  students: { type: [String], default: [] },
  weeks: Number,
  hoursPerSession: Number,
  prerequisites: { type: [String], default: [] },
  objectives: { type: [String], default: [] },
  evaluate: { type: Boolean, default: null },
  evaluationMethods: { type: [String], default: [] },
  sections: { type: [SectionSchema], default: [] },
  resourceFiles: { type: [FileRefSchema], default: [] },
  resourceLinks: { type: [String], default: [] },
  format: { type: [String], default: [] },
  teacherServices: { type: [String], default: [] },
  studentServices: { type: [String], default: [] }
}, { _id: false })

const SyllabusBlockSchema = new Schema({
  type: String,
  order: Number,
  payload: { type: Schema.Types.Mixed, default: {} }
}, { _id: false })

const SyllabusSchema = new Schema({
  name: { type: String, default: '' },
  description: { type: String, default: '' },
  blocks: { type: [SyllabusBlockSchema], default: [] }
}, { _id: false })

export interface ISubmission extends Document {
  _id: Types.ObjectId
  createdAt: Date
  updatedAt: Date
  author: Record<string, any>
  answers: Record<string, any>
  syllabus: { name: string; description: string; blocks: any[] }
  deletedAt?: Date | null
}

const SubmissionSchema = new Schema<ISubmission>({
  author: { type: AuthorSchema, default: () => ({}) },
  answers: { type: AnswersSchema, default: () => ({}) },
  syllabus: { type: SyllabusSchema, default: () => ({}) },
  // Soft delete: when set, the submission is hidden from the main list and
  // shown under "Recently deleted" until restored.
  deletedAt: { type: Date, default: null }
}, { timestamps: true })

SubmissionSchema.index({ createdAt: -1 })

export const Submission =
  (mongoose.models.Submission as mongoose.Model<ISubmission>) ||
  mongoose.model<ISubmission>('Submission', SubmissionSchema)
