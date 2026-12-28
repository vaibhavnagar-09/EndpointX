import mongoose from 'mongoose';

const kvSchema = new mongoose.Schema(
  {
    key: { type: String, trim: true, default: '', maxlength: 200 },
    value: { type: String, default: '', maxlength: 2000 },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const savedRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    collectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Collection',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Request name is required'],
      trim: true,
      maxlength: [100, 'Request name must be at most 100 characters'],
    },
    method: {
      type: String,
      required: true,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      default: 'GET',
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
      trim: true,
      maxlength: 2048,
    },
    headers: {
      type: [kvSchema],
      default: [],
    },
    queryParams: {
      type: [kvSchema],
      default: [],
    },
    body: {
      type: String,
      default: '',
      maxlength: 256000,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

savedRequestSchema.index({ userId: 1, collectionId: 1, updatedAt: -1 });

export const SavedRequest = mongoose.model('SavedRequest', savedRequestSchema);
