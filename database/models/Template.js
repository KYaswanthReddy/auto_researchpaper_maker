import mongoose from 'mongoose';

const templateSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    format: {
      type: String,
      enum: ['IEEE', 'APA', 'ACM', 'Springer'],
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    layout: {
      type: String,
      enum: ['single-column', 'two-column'],
      default: 'two-column',
    },
    recommendedLength: {
      type: String,
      enum: ['short', 'standard', 'extended'],
      default: 'standard',
    },
    tone: {
      type: String,
      enum: ['formal-academic', 'concise-technical', 'survey-review'],
      default: 'formal-academic',
    },
    defaultSections: {
      type: [String],
      required: true,
      default: [],
    },
    sampleKeywords: {
      type: [String],
      default: [],
    },
    sampleDomain: {
      type: String,
      default: 'Computer Science & AI',
    },
  },
  {
    timestamps: true,
    collection: 'templates',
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

templateSchema.index({ format: 1, category: 1 });

templateSchema.statics.findByFormat = function findByFormat(format) {
  return this.find({ format }).sort({ name: 1 });
};

export const Template = mongoose.models.Template || mongoose.model('Template', templateSchema);
export default Template;
