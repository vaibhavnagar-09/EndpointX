import mongoose from 'mongoose';

const monitorCheckSchema = new mongoose.Schema(
  {
    monitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Monitor',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    checkedAt: {
      type: Date,
      required: true,
      default: Date.now,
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
    outcome: {
      type: String,
      required: true,
      enum: ['success', 'slow', 'failed', 'timeout'],
    },
    errorMessage: {
      type: String,
      default: null,
      maxlength: 500,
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

monitorCheckSchema.index({ monitorId: 1, checkedAt: -1 });
monitorCheckSchema.index({ userId: 1, checkedAt: -1 });
// auto delete checks after 30 days
monitorCheckSchema.index({ checkedAt: 1 }, { expireAfterSeconds: 2592000 });

export const MonitorCheck = mongoose.model('MonitorCheck', monitorCheckSchema);
