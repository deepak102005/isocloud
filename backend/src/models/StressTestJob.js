import mongoose from 'mongoose';

const stressTestJobSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    functionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Function', required: true, index: true },
    status: {
      type: String,
      enum: ['running', 'completed', 'cancelled', 'failed'],
      default: 'running',
    },
    totalRequests: { type: Number, required: true },
    concurrency: { type: Number, required: true },
    completedRequests: { type: Number, default: 0 },
    successCount: { type: Number, default: 0 },
    failureCount: { type: Number, default: 0 },
    avgLatencyMs: { type: Number, default: 0 },
    p95LatencyMs: { type: Number, default: 0 },
    requestsPerSecond: { type: Number, default: 0 },
    avgMemoryBytes: { type: Number, default: null },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const StressTestJob = mongoose.model('StressTestJob', stressTestJobSchema);
