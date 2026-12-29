import mongoose from 'mongoose';

const functionVersionSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    functionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Function', required: true, index: true },
    version: { type: Number, required: true },
    language: { type: String, enum: ['javascript', 'typescript'], default: 'javascript' },
    sourceCode: { type: String, required: true },
    compiledCode: { type: String, required: true },
    checksum: { type: String, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

functionVersionSchema.index({ functionId: 1, version: 1 }, { unique: true });
functionVersionSchema.index({ tenantId: 1, functionId: 1, version: -1 });

export const FunctionVersion = mongoose.model('FunctionVersion', functionVersionSchema);
