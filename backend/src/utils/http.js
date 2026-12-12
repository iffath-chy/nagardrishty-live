export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function sendSuccess(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

export function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}
