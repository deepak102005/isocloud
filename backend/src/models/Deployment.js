import mongoose from 'mongoose';

const deploymentSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    functionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Function', required: true, index: true },
    versionId: { type: mongoose.Schema.Types.ObjectId, ref: 'FunctionVersion', required: true },
    versionNumber: { type: Number, required: true },
    endpoint: { type: String, required: true },
    visibility: { type: String, enum: ['private', 'public'], default: 'private' },
    status: { type: String, enum: ['active', 'disabled', 'superseded'], default: 'active' },
    deployedAt: { type: Date, default: Date.now },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

deploymentSchema.index({ tenantId: 1, functionId: 1, deployedAt: -1 });

export const Deployment = mongoose.model('Deployment', deploymentSchema);
