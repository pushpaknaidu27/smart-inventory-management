export default function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = error.statusCode ?? error.status;
  let message = error.message;

  if (error.code === 11000) {
    statusCode = 409;
    message = "A record with that unique value already exists.";
  } else if (error.name === "ValidationError") {
    statusCode = 400;
    message = "Request validation failed.";
  } else if (error.name === "CastError") {
    statusCode = 400;
    message = "Invalid value provided.";
  } else if (error instanceof SyntaxError && Object.hasOwn(error, "body")) {
    statusCode = 400;
    message = "Invalid JSON request body.";
  }

  statusCode =
    Number.isInteger(statusCode) && statusCode >= 400 && statusCode <= 599
      ? statusCode
      : 500;

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Internal server error" : message,
  });
}
