import mongoose from 'mongoose';

const invocationSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  functionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Function', required: true, index: true },
  deploymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Deployment', default: null },
  executionId: { type: String, required: true, index: true },
  status: { type: String, enum: ['success', 'error', 'timeout'], required: true },
  executionTimeMs: { type: Number, default: null },
  initializationTimeMs: { type: Number, default: null },
  totalDurationMs: { type: Number, default: 0 },
  heapMemoryBytes: { type: Number, default: null },
  cpuTimeMs: { type: Number, default: null },
  coldStart: { type: Boolean, default: true },
  errorCode: { type: String, default: null },
  timestamp: { type: Date, default: Date.now, index: true },
});

invocationSchema.index({ tenantId: 1, timestamp: -1 });
invocationSchema.index({ tenantId: 1, functionId: 1, timestamp: -1 });

export const Invocation = mongoose.model('Invocation', invocationSchema);
