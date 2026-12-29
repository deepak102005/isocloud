import mongoose from 'mongoose';

const functionSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: '', maxlength: 500 },
    language: { type: String, enum: ['javascript', 'typescript'], default: 'javascript' },
    sourceCode: { type: String, required: true },
    runtimeConfig: {
      memoryLimitMb: { type: Number, default: 64, min: 8, max: 512 },
      timeoutMs: { type: Number, default: 500, min: 20, max: 10000 },
    },
    permissions: {
      allowKv: { type: Boolean, default: true },
      allowSecrets: { type: Boolean, default: false },
      allowFetch: { type: Boolean, default: false },
      allowedDomains: { type: [String], default: [] },
    },
    status: { type: String, enum: ['draft', 'deployed', 'disabled'], default: 'draft' },
    activeDeploymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Deployment', default: null },
    lastExecutedAt: { type: Date, default: null },
    lastExecutionStatus: { type: String, default: null },
  },
  { timestamps: true }
);

functionSchema.index({ tenantId: 1, slug: 1 }, { unique: true });

export const FunctionModel = mongoose.model('Function', functionSchema);
