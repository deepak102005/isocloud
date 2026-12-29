import {
  getDashboardSummary,
  getTelemetryData,
  getExecutionLogs,
} from '../services/telemetry.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function dashboardSummary(req, res, next) {
  try {
    const summary = await getDashboardSummary(req.tenantId, { range: req.query.range });
    return sendSuccess(res, { data: summary });
  } catch (err) {
    next(err);
  }
}

export async function telemetry(req, res, next) {
  try {
    const data = await getTelemetryData(req.tenantId, {
      functionId: req.params.id || req.query.functionId || null,
      range: req.query.range,
    });
    return sendSuccess(res, { data });
  } catch (err) {
    next(err);
  }
}

export async function logs(req, res, next) {
  try {
    const data = await getExecutionLogs(req.tenantId, {
      functionId: req.params.id || req.query.functionId || null,
      level: req.query.level,
      search: req.query.search,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Math.min(200, Number(req.query.limit)) : 50,
    });
    return sendSuccess(res, { data });
  } catch (err) {
    next(err);
  }
}
