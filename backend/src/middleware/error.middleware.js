
export function notFound(req, _res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

export function errorHandler(error, _req, res, _next) {
  let status = Number(error.status || error.statusCode || 500);

  // Handle Multer file upload errors
  if (error.code === "LIMIT_FILE_SIZE") {
    status = 413;
  }

  if (error.code === "LIMIT_UNEXPECTED_FILE") {
    status = 400;
  }

  if (status >= 500) console.error(error);

  res.status(status).json({
    success: false,
    message:
      status >= 500
        ? "An unexpected server error occurred."
        : error.message,
    ...(process.env.NODE_ENV !== "production" && status >= 500
      ? { detail: error.message }
      : {})
  });
}
