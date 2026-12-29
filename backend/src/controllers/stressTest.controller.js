import { startStressTest, getStressTestJob, cancelStressTestJob } from '../services/stressTest.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function start(req, res, next) {
  try {
    const job = await startStressTest(req.tenant, req.user._id, req.params.id, req.body);
    return sendSuccess(res, {
      status: 202,
      message: 'Stress test started',
      data: { job },
    });
  } catch (err) {
    next(err);
  }
}

export async function getJob(req, res, next) {
  try {
    const job = await getStressTestJob(req.tenantId, req.params.jobId);
    return sendSuccess(res, { data: { job } });
  } catch (err) {
    next(err);
  }
}

export async function cancelJob(req, res, next) {
  try {
    const job = await cancelStressTestJob(req.tenantId, req.params.jobId);
    return sendSuccess(res, { message: 'Stress test cancelled', data: { job } });
  } catch (err) {
    next(err);
  }
}
