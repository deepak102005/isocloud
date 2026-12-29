import mongoose from 'mongoose';

const executionLogSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  functionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Function', required: true, index: true },
  executionId: { type: String, required: true, index: true },
  level: { type: String, enum: ['INFO', 'DEBUG', 'WARN', 'ERROR'], default: 'INFO' },
  message: { type: String, required: true, maxlength: 4096 },
  status: { type: String, enum: ['success', 'error', 'timeout'], default: 'success' },
  timestamp: { type: Date, default: Date.now },
});

executionLogSchema.index({ tenantId: 1, timestamp: -1 });
executionLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 14 });

export const ExecutionLog = mongoose.model('ExecutionLog', executionLogSchema);
