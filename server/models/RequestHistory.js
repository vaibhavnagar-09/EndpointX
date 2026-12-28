import mongoose from 'mongoose';

const redactedPairSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true, maxlength: 200 },
    value: { type: String, default: '', maxlength: 2000 },
    redacted: { type: Boolean, default: false },
  },
  { _id: false }
);

const requestHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    savedRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SavedRequest',
      default: null,
    },
    method: {
      type: String,
      required: true,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    },
    url: {
      type: String,
      required: true,
      maxlength: 2048,
    },
    requestHeaders: {
      type: [redactedPairSchema],
      default: [],
    },
    queryParams: {
      type: [redactedPairSchema],
      default: [],
    },
    requestBodyPreview: {
      type: String,
      default: '',
      maxlength: 2100,
    },
    statusCode: {
      type: Number,
      default: null,
    },
    responseTimeMs: {
      type: Number,
      required: true,
      default: 0,
    },
    responseSizeBytes: {
      type: Number,
      default: 0,
    },
    success: {
      type: Boolean,
      required: true,
      default: false,
    },
    errorType: {
      type: String,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
      maxlength: 500,
    },
    executedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// index for faster history queries
requestHistorySchema.index({ userId: 1, executedAt: -1 });
// auto delete history after 30 days
requestHistorySchema.index({ executedAt: 1 }, { expireAfterSeconds: 2592000 });

export const RequestHistory = mongoose.model('RequestHistory', requestHistorySchema);
