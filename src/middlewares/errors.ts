import { Router, Request, Response, NextFunction } from 'express';
import util from 'util';

import { ResourceNotfound, BadRequest, Conflict } from '@/utils/custom-errors';
import logger from '@/utils/logger';

interface PgError extends Error {
  code?: string;
  detail?: string;
}

export const handleNotFound = (req: Request, res: Response) => {
  const err = res.locals.err ? res.locals.err : null;
  const errors = ['Not found'];
  if (err && err.message) {
    errors.push(err.message);
  }
  res
    .status(404)
    .send({
      code: 404,
      status: 'Error',
      message: util.format('Resource %s not found', req.url),
      errors,
    })
    .end();
};

export const errorNotFoundMiddleware = (): Router =>
  Router().use(handleNotFound);

export const handleBadRequest = (err: Error, req: Request, res: Response) => {
  res
    .status(400)
    .send({
      code: 400,
      status: 'Error',
      message: util.format('Cannot process the request for %s', req.url),
      errors: [err.message || 'Bad request'],
    })
    .end();
};

export const handleConflict = (err: Error, req: Request, res: Response) => {
  res
    .status(409)
    .send({
      code: 409,
      status: 'Error',
      message: util.format('Conflict while processing %s', req.url),
      errors: [err.message || 'Resource already exists'],
    })
    .end();
};

const mapDatabaseError = (err: PgError): Error | null => {
  switch (err.code) {
    case '23505':
      return new Conflict('Resource already exists');
    case '23503':
      return new BadRequest('Referenced resource does not exist');
    case '22P02':
      return new BadRequest('Invalid input syntax');
    default:
      return null;
  }
};

export const errorMiddlware =
  () => (err: PgError, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);

    const mappedErr = mapDatabaseError(err) || err;

    switch (mappedErr.name) {
      case ResourceNotfound.name:
        res.locals.err = mappedErr;
        return handleNotFound(req, res);
      case BadRequest.name:
        return handleBadRequest(mappedErr, req, res);
      case Conflict.name:
        return handleConflict(mappedErr, req, res);
      default: {
        logger.error('Unhandled error', {
          url: req.url,
          method: req.method,
          error: mappedErr.message,
          stack: mappedErr.stack,
        });
        const isProduction = process.env.NODE_ENV === 'production';
        return res
          .status(500)
          .send({
            code: 500,
            status: 'Error',
            message: isProduction
              ? 'Internal server error'
              : mappedErr.message || 'Internal server error',
          })
          .end();
      }
    }
  };

export default errorMiddlware;
