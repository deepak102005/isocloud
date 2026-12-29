import mongoose from 'mongoose';

const kvRecordSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    key: { type: String, required: true, trim: true, maxlength: 256 },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

kvRecordSchema.index({ tenantId: 1, key: 1 }, { unique: true });
kvRecordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const KVRecord = mongoose.model('KVRecord', kvRecordSchema);
