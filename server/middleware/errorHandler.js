import mongoose from 'mongoose';
import HttpError from './HttpError.js';

export default function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  let status = 500;
  let message = 'Internal server error';
  let details;

  if (err instanceof HttpError) {
    status = err.status;
    message = err.message;
    details = err.details;
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((item) => ({ field: item.path, message: item.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = 'Invalid id';
  } else if (err?.code === 11000) {
    status = 409;
    message = 'Duplicate value';
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON';
  } else {
    console.error(err);
  }

  const error = { status, message };
  if (details !== undefined) error.details = details;
  res.status(status).json({ error });
}
