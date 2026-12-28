import mongoose from 'mongoose';

const monitorHeaderSchema = new mongoose.Schema(
  {
    key: { type: String, trim: true, default: '', maxlength: 200 },
    value: { type: String, default: '', maxlength: 2000 },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const monitorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Monitor name is required'],
      trim: true,
      maxlength: [80, 'Monitor name must be at most 80 characters'],
    },
    url: {
      type: String,
      required: [true, 'Monitor URL is required'],
      trim: true,
      maxlength: 2048,
    },
    method: {
      type: String,
      required: true,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      default: 'GET',
    },
    headers: {
      type: [monitorHeaderSchema],
      default: [],
    },
    intervalMinutes: {
      type: Number,
      required: true,
      enum: [1, 5, 10, 15, 30, 60],
      default: 5,
    },
    slowThresholdMs: {
      type: Number,
      default: 1000,
      min: 100,
      max: 10000,
    },
    expectedStatusCodes: {
      type: [Number],
      default: [200, 201, 204],
    },
    status: {
      type: String,
      enum: ['active', 'paused'],
      default: 'active',
    },
    currentState: {
      type: String,
      enum: ['online', 'degraded', 'offline', 'pending'],
      default: 'pending',
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    lastStatusCode: {
      type: Number,
      default: null,
    },
    lastResponseTimeMs: {
      type: Number,
      default: null,
    },
    reliabilityScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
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

monitorSchema.index({ userId: 1, status: 1 });

export const Monitor = mongoose.model('Monitor', monitorSchema);
