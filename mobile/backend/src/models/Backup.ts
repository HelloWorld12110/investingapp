import mongoose from 'mongoose'

const BackupSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true, unique: true },
    blob: { type: Buffer, required: true },
  },
  { timestamps: true },
)

export const Backup = mongoose.models.Backup || mongoose.model('Backup', BackupSchema)
