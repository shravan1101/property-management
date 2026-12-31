// Every API error leaves here as { message, fields? }.
export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export const CHECK_FIELDS = 'Check the marked fields.';

export function notFound() {
  throw new HttpError(404, 'Not found.');
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = 500;
  let message = 'Something went wrong on the server.';
  let fields;

  if (error instanceof HttpError) {
    ({ status, message, fields } = error);
  } else if (error.type === 'entity.parse.failed') {
    [status, message] = [400, 'The request could not be read.'];
  } else if (error.type === 'entity.too.large') {
    [status, message] = [413, 'The request is too large.'];
  } else if (error.code === 11000) {
    const key = Object.keys(error.keyPattern ?? {})[0];
    [status, message] = [409, 'That value is already used.'];
    if (key) fields = { [key]: `That ${key} is already used.` };
  } else if (error.status >= 400 && error.status < 500) {
    [status, message] = [error.status, 'The request could not be read.'];
  } else {
    // Only the error itself: request bodies can hold passwords.
    console.error(error);
  }

  res.status(status).json(fields ? { message, fields } : { message });
}
