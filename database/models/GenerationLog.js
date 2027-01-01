import mongoose from 'mongoose';

const generationLogSchema = new mongoose.Schema(
  {
    paperId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Paper',
      default: null,
      index: true,
    },
    paperTitle: {
      type: String,
      required: true,
      trim: true,
    },
    action: {
      type: String,
      enum: ['generate-paper', 'regenerate-section', 'suggest-references', 'export', 'plagiarism-check'],
      required: true,
    },
    target: {
      type: String,
      default: '',
    },
    engine: {
      type: String,
      default: 'scholarforge-synthesis-v1',
    },
    wordCountDelta: {
      type: Number,
      default: 0,
    },
    durationMs: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'generation_logs',
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        return ret;
      },
    },
  }
);

generationLogSchema.index({ createdAt: -1 });
generationLogSchema.index({ action: 1, createdAt: -1 });

generationLogSchema.statics.findRecent = function findRecent(limit = 25) {
  const safeLimit = Math.min(Math.max(Number(limit) || 25, 1), 100);
  return this.find().sort({ createdAt: -1 }).limit(safeLimit);
};

export const GenerationLog =
  mongoose.models.GenerationLog || mongoose.model('GenerationLog', generationLogSchema);
export default GenerationLog;
