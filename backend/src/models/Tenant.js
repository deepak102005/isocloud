import mongoose from 'mongoose';

const tenantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    resourceQuotas: {
      maxFunctions: { type: Number, default: 50 },
      maxMemoryMb: { type: Number, default: 64 },
      maxTimeoutMs: { type: Number, default: 500 },
      maxInvocationsPerMinute: { type: Number, default: 120 },
      maxKvKeys: { type: Number, default: 500 },
      maxSecrets: { type: Number, default: 50 },
    },
  },
  { timestamps: true }
);

export const Tenant = mongoose.model('Tenant', tenantSchema);
