import mongoose from 'mongoose';

const telemetrySchema = new mongoose.Schema(
  {
    timestamp: { type: Date, default: Date.now, required: true },
    metadata: {
      tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
      functionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Function', required: true },
    },
    executionTimeMs: { type: Number, default: null },
    memoryUsageBytes: { type: Number, default: null },
    cpuTimeMs: { type: Number, default: null },
    status: { type: String, enum: ['success', 'error', 'timeout'], required: true },
  },
  {
    timeseries: {
      timeField: 'timestamp',
      metaField: 'metadata',
      granularity: 'seconds',
    },
    expireAfterSeconds: 60 * 60 * 24 * 14, // 14 days retention
  }
);

telemetrySchema.index({ 'metadata.tenantId': 1, timestamp: -1 });

export const Telemetry = mongoose.model('Telemetry', telemetrySchema);
