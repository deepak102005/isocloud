import mongoose from 'mongoose';

const secretSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    functionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Function', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 128 },
    encryptedValue: { type: String, required: true, select: false },
    initializationVector: { type: String, required: true, select: false },
    authenticationTag: { type: String, required: true, select: false },
    keyVersion: { type: Number, default: 1 },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.encryptedValue;
        delete ret.initializationVector;
        delete ret.authenticationTag;
        delete ret.__v;
        return ret;
      },
    },
  }
);

secretSchema.index({ tenantId: 1, functionId: 1, name: 1 }, { unique: true });

export const Secret = mongoose.model('Secret', secretSchema);
