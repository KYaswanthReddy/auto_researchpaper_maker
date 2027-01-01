import mongoose from 'mongoose';

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    affiliation: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    email: {
      type: String,
      default: '',
      trim: true,
      maxlength: 160,
    },
    orcid: {
      type: String,
      default: '',
      trim: true,
      maxlength: 40,
    },
  },
  { _id: false }
);

const sectionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
    },
    heading: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    content: {
      type: String,
      default: '',
    },
    order: {
      type: Number,
      required: true,
      min: 0,
    },
    locked: {
      type: Boolean,
      default: false,
    },
    wordCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const referenceSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
    },
    key: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    authors: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    venue: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    year: {
      type: Number,
      min: 1900,
      max: 2100,
      default: new Date().getFullYear(),
    },
    doi: {
      type: String,
      default: '',
      trim: true,
      maxlength: 160,
    },
    url: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400,
    },
    suggested: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const metadataSchema = new mongoose.Schema(
  {
    problemStatement: { type: String, default: '', maxlength: 2000 },
    methodologyNotes: { type: String, default: '', maxlength: 2000 },
    contributions: { type: [String], default: [] },
    dataset: { type: String, default: '', maxlength: 300 },
    metrics: { type: [String], default: [] },
    templateKey: { type: String, default: 'ieee-conference' },
    tone: {
      type: String,
      enum: ['formal-academic', 'concise-technical', 'survey-review'],
      default: 'formal-academic',
    },
    targetLength: {
      type: String,
      enum: ['short', 'standard', 'extended'],
      default: 'standard',
    },
    layout: {
      type: String,
      enum: ['single-column', 'two-column'],
      default: 'two-column',
    },
    citationStyle: {
      type: String,
      enum: ['IEEE', 'APA', 'ACM', 'Springer'],
      default: 'IEEE',
    },
    generationCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastGeneratedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const paperSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Paper title is required'],
      trim: true,
      minlength: 3,
      maxlength: 260,
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
      maxlength: 260,
    },
    domain: {
      type: String,
      required: true,
      trim: true,
      default: 'Computer Science & AI',
      maxlength: 120,
    },
    format: {
      type: String,
      enum: ['IEEE', 'APA', 'ACM', 'Springer'],
      default: 'IEEE',
    },
    status: {
      type: String,
      enum: ['draft', 'generated', 'in-review', 'ready'],
      default: 'draft',
    },
    abstract: {
      type: String,
      default: '',
    },
    keywords: {
      type: [String],
      default: [],
    },
    authors: {
      type: [authorSchema],
      default: [],
    },
    sections: {
      type: [sectionSchema],
      default: [],
    },
    references: {
      type: [referenceSchema],
      default: [],
    },
    metadata: {
      type: metadataSchema,
      default: () => ({}),
    },
    totalWordCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'papers',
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

function countWords(text = '') {
  const trimmed = String(text).trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

paperSchema.pre('save', function updateWordCounts() {
  let sectionTotal = 0;
  this.sections = (this.sections || []).map((section, idx) => {
    const wc = countWords(section.content);
    sectionTotal += wc;
    return {
      ...(section.toObject ? section.toObject() : section),
      order: typeof section.order === 'number' ? section.order : idx,
      wordCount: wc,
    };
  });
  this.totalWordCount = countWords(this.abstract) + sectionTotal;
});

paperSchema.index({ title: 'text', abstract: 'text', keywords: 'text', domain: 'text' });
paperSchema.index({ status: 1, updatedAt: -1 });
paperSchema.index({ format: 1, createdAt: -1 });

paperSchema.statics.countByStatus = async function countByStatus() {
  const rows = await this.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  return rows.reduce((acc, row) => ({ ...acc, [row._id]: row.count }), {});
};

export const Paper = mongoose.models.Paper || mongoose.model('Paper', paperSchema);
export default Paper;
