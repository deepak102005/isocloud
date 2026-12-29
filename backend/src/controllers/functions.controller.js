import {
  listFunctions,
  getFunctionById,
  createFunction,
  updateFunction,
  deleteFunction,
  listFunctionVersions,
} from '../services/function.service.js';
import { executeFunctionTest } from '../services/execution.service.js';
import { deployFunction } from '../services/deployment.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function list(req, res, next) {
  try {
    const functions = await listFunctions(req.tenantId, {
      search: req.query.search,
      status: req.query.status,
    });
    return sendSuccess(res, { data: { functions } });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req, res, next) {
  try {
    const fn = await getFunctionById(req.tenantId, req.params.id);
    return sendSuccess(res, { data: { function: fn } });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const fn = await createFunction(req.tenant, req.user._id, req.body);
    return sendSuccess(res, {
      status: 201,
      message: 'Function created successfully',
      data: { function: fn },
    });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const fn = await updateFunction(req.tenant, req.params.id, req.body);
    return sendSuccess(res, {
      message: 'Function updated successfully',
      data: { function: fn },
    });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await deleteFunction(req.tenantId, req.params.id);
    return sendSuccess(res, { message: 'Function deleted successfully' });
  } catch (err) {
    next(err);
  }
}

export async function test(req, res, next) {
  try {
    const outcome = await executeFunctionTest(req.tenant, req.params.id, req.body);
    return sendSuccess(res, {
      message: outcome.success ? 'Execution completed' : 'Execution failed',
      data: outcome,
    });
  } catch (err) {
    next(err);
  }
}

export async function deploy(req, res, next) {
  try {
    const result = await deployFunction(req.tenant, req.user._id, req.params.id, req.body);
    return sendSuccess(res, {
      status: 201,
      message: 'Function deployed successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function versions(req, res, next) {
  try {
    const items = await listFunctionVersions(req.tenantId, req.params.id);
    return sendSuccess(res, { data: { versions: items } });
  } catch (err) {
    next(err);
  }
}
