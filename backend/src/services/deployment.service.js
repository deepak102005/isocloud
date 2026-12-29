import { FunctionModel } from '../models/FunctionModel.js';
import { FunctionVersion } from '../models/FunctionVersion.js';
import { Deployment } from '../models/Deployment.js';
import { compileFunctionSource } from '../runtime/index.js';
import { scopeToTenant } from '../security/TenantIsolation.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { emitToTenant } from '../sockets/socketServer.js';

export async function deployFunction(tenant, userId, functionId, { visibility = 'private' } = {}) {
  const fn = await FunctionModel.findOne(scopeToTenant(tenant._id, { _id: functionId }));
  if (!fn) {
    throw new NotFoundError('Function not found');
  }

  const compiled = await compileFunctionSource(fn.sourceCode, fn.language);

  const latestVersion = await FunctionVersion.findOne({ tenantId: tenant._id, functionId: fn._id })
    .sort({ version: -1 })
    .lean();
  const nextVersionNumber = (latestVersion?.version ?? 0) + 1;

  const versionDoc = await FunctionVersion.create({
    tenantId: tenant._id,
    functionId: fn._id,
    version: nextVersionNumber,
    language: fn.language,
    sourceCode: fn.sourceCode,
    compiledCode: compiled.compiledCode,
    checksum: compiled.checksum,
    createdBy: userId,
  });

  await Deployment.updateMany(
    { tenantId: tenant._id, functionId: fn._id, status: 'active' },
    { $set: { status: 'superseded' } }
  );

  const endpoint = `/fn/${tenant.slug}/${fn.slug}`;
  const deployment = await Deployment.create({
    tenantId: tenant._id,
    functionId: fn._id,
    versionId: versionDoc._id,
    versionNumber: nextVersionNumber,
    endpoint,
    visibility,
    status: 'active',
    deployedAt: new Date(),
    createdBy: userId,
  });

  fn.status = 'deployed';
  fn.activeDeploymentId = deployment._id;
  await fn.save();

  emitToTenant(tenant._id, 'deployment:updated', {
    functionId: String(fn._id),
    deploymentId: String(deployment._id),
    versionNumber: nextVersionNumber,
    status: 'active',
  });

  return { deployment: deployment.toJSON(), version: versionDoc.toJSON() };
}

export async function listDeployments(tenantId) {
  return Deployment.find(scopeToTenant(tenantId))
    .populate('functionId', 'name slug language status')
    .sort({ deployedAt: -1 })
    .lean();
}

export async function rollbackDeployment(tenant, userId, deploymentId, targetVersionId) {
  const existing = await Deployment.findOne(scopeToTenant(tenant._id, { _id: deploymentId }));
  if (!existing) {
    throw new NotFoundError('Deployment not found');
  }

  const targetVersion = await FunctionVersion.findOne({
    tenantId: tenant._id,
    functionId: existing.functionId,
    ...(targetVersionId ? { _id: targetVersionId } : { version: { $lt: existing.versionNumber } }),
  }).sort({ version: -1 });

  if (!targetVersion) {
    throw new ValidationError('No previous version available for rollback');
  }

  const fn = await FunctionModel.findOne({ tenantId: tenant._id, _id: existing.functionId });
  if (!fn) {
    throw new NotFoundError('Associated function not found');
  }

  await Deployment.updateMany(
    { tenantId: tenant._id, functionId: fn._id, status: 'active' },
    { $set: { status: 'superseded' } }
  );

  const newDeployment = await Deployment.create({
    tenantId: tenant._id,
    functionId: fn._id,
    versionId: targetVersion._id,
    versionNumber: targetVersion.version,
    endpoint: existing.endpoint,
    visibility: existing.visibility,
    status: 'active',
    deployedAt: new Date(),
    createdBy: userId,
  });

  fn.status = 'deployed';
  fn.activeDeploymentId = newDeployment._id;
  await fn.save();

  emitToTenant(tenant._id, 'deployment:updated', {
    functionId: String(fn._id),
    deploymentId: String(newDeployment._id),
    versionNumber: targetVersion.version,
    status: 'active',
  });

  return newDeployment.toJSON();
}

export async function updateDeploymentStatus(tenantId, deploymentId, status) {
  if (!['active', 'disabled'].includes(status)) {
    throw new ValidationError('Invalid deployment status');
  }

  const deployment = await Deployment.findOneAndUpdate(
    scopeToTenant(tenantId, { _id: deploymentId }),
    { $set: { status } },
    { new: true }
  );

  if (!deployment) {
    throw new NotFoundError('Deployment not found');
  }

  await FunctionModel.findByIdAndUpdate(deployment.functionId, {
    status: status === 'active' ? 'deployed' : 'disabled',
  });

  emitToTenant(tenantId, 'deployment:updated', {
    functionId: String(deployment.functionId),
    deploymentId: String(deployment._id),
    status,
  });

  return deployment.toJSON();
}
