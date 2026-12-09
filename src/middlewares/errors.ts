import { Router, Request, Response, NextFunction } from 'express';
import util from 'util';

import { ResourceNotfound, BadRequest } from '@/utils/custom-errors';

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
      errors: [err.message || {}],
    })
    .end();
};

export const errorMiddlware =
  () => (err: Error, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);
    switch (err.name) {
      case ResourceNotfound.name:
        res.locals.err = err;
        return handleNotFound(req, res);
      case BadRequest.name:
        return handleBadRequest(err, req, res);
      default:
        res
          .status(500)
          .send({
            code: 500,
            status: 'Error',
            message: err.message || {},
          })
          .end();
    }
  };

export default errorMiddlware;
