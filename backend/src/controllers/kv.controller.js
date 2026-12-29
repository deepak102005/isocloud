import { listKvRecords, getKvRecord, upsertKvRecord, deleteKvRecord } from '../services/kv.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function list(req, res, next) {
  try {
    const records = await listKvRecords(req.tenantId, { search: req.query.search });
    return sendSuccess(res, { data: { records } });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req, res, next) {
  try {
    const record = await getKvRecord(req.tenantId, req.params.key);
    return sendSuccess(res, { data: { record } });
  } catch (err) {
    next(err);
  }
}

export async function upsert(req, res, next) {
  try {
    const record = await upsertKvRecord(
      req.tenant,
      req.params.key,
      req.body.value,
      req.body.ttlSeconds
    );
    return sendSuccess(res, { message: 'KV record saved', data: { record } });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await deleteKvRecord(req.tenantId, req.params.key);
    return sendSuccess(res, { message: 'KV record deleted' });
  } catch (err) {
    next(err);
  }
}
