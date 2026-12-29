export function sendSuccess(res, { status = 200, message = 'Operation completed successfully', data = {} } = {}) {
  return res.status(status).json({
    success: true,
    message,
    data,
  });
}

export function sendError(res, { status = 500, message = 'Operation failed', code = 'INTERNAL_ERROR', details } = {}) {
  const payload = {
    success: false,
    message,
    error: { code },
  };
  if (details !== undefined) {
    payload.error.details = details;
  }
  return res.status(status).json(payload);
}
