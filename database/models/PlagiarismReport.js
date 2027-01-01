import mongoose from 'mongoose';

const matchedPhraseSchema = new mongoose.Schema(
  {
    phrase: { type: String, required: true, trim: true },
    sectionHeading: { type: String, default: 'General' },
    occurrences: { type: Number, default: 1, min: 1 },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    sourceId: { type: String, required: true, trim: true },
    sourceTitle: { type: String, required: true, trim: true, maxlength: 260 },
    sourceType: {
      type: String,
      enum: ['library', 'corpus', 'comparison'],
      required: true,
    },
    similarityPercent: { type: Number, required: true, min: 0, max: 100 },
    jaccardPercent: { type: Number, default: 0, min: 0, max: 100 },
    cosinePercent: { type: Number, default: 0, min: 0, max: 100 },
    overlapCount: { type: Number, default: 0, min: 0 },
    wordCount: { type: Number, default: 0, min: 0 },
    matchedPhrases: { type: [matchedPhraseSchema], default: [] },
  },
  { _id: false }
);

const sectionBreakdownSchema = new mongoose.Schema(
  {
    sectionId: { type: String, required: true },
    heading: { type: String, required: true },
    wordCount: { type: Number, default: 0, min: 0 },
    similarityScore: { type: Number, default: 0, min: 0, max: 100 },
    originalityScore: { type: Number, default: 100, min: 0, max: 100 },
    topSource: { type: String, default: '' },
    flaggedPhrases: { type: [String], default: [] },
  },
  { _id: false }
);

const repeatedPhraseSchema = new mongoose.Schema(
  {
    phrase: { type: String, required: true },
    count: { type: Number, required: true, min: 2 },
    sections: { type: [String], default: [] },
  },
  { _id: false }
);

const plagiarismReportSchema = new mongoose.Schema(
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
      maxlength: 260,
    },
    sourceType: {
      type: String,
      enum: ['paper', 'text'],
      default: 'paper',
    },
    checkedWordCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    similarityScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    originalityScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    riskLevel: {
      type: String,
      enum: ['low', 'moderate', 'high'],
      required: true,
    },
    ngramSize: {
      type: Number,
      default: 5,
      min: 3,
      max: 8,
    },
    comparedSourceCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    matches: {
      type: [matchSchema],
      default: [],
    },
    sectionBreakdown: {
      type: [sectionBreakdownSchema],
      default: [],
    },
    internalRepetition: {
      repeatedPhraseCount: { type: Number, default: 0, min: 0 },
      phrases: { type: [repeatedPhraseSchema], default: [] },
    },
    summary: {
      type: String,
      default: '',
      maxlength: 600,
    },
    engine: {
      type: String,
      default: 'scholarforge-ngram-cosine-v1',
    },
  },
  {
    timestamps: true,
    collection: 'plagiarism_reports',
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

plagiarismReportSchema.index({ createdAt: -1 });
plagiarismReportSchema.index({ paperId: 1, createdAt: -1 });
plagiarismReportSchema.index({ riskLevel: 1, createdAt: -1 });

plagiarismReportSchema.statics.findByRisk = function findByRisk(riskLevel, limit = 20) {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  return this.find({ riskLevel }).sort({ createdAt: -1 }).limit(safeLimit);
};

export const PlagiarismReport =
  mongoose.models.PlagiarismReport || mongoose.model('PlagiarismReport', plagiarismReportSchema);
export default PlagiarismReport;
