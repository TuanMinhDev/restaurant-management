import type { Request, RequestHandler, Response } from 'express';
import type { z } from 'zod';
import type { AuthContext } from './auth-context';
import { unauthorized } from './app-error';

interface HandlerSchemas<B extends z.ZodType, Q extends z.ZodType, P extends z.ZodType> {
  body?: B;
  query?: Q;
  params?: P;
  status?: number;
}

interface HandlerContext<B, Q, P> {
  body: B;
  query: Q;
  params: P;
  req: Request;
  res: Response;
  readonly auth: AuthContext;
}

export function defineHandler<
  B extends z.ZodType = z.ZodUndefined,
  Q extends z.ZodType = z.ZodUndefined,
  P extends z.ZodType = z.ZodUndefined,
>(
  schemas: HandlerSchemas<B, Q, P>,
  run: (context: HandlerContext<z.output<B>, z.output<Q>, z.output<P>>) => unknown,
): RequestHandler {
  return async (req, res) => {
    const result = await run({
      params: schemas.params?.parse(req.params) as z.output<P>,
      query: schemas.query?.parse(req.query) as z.output<Q>,
      body: schemas.body?.parse(req.body) as z.output<B>,
      req,
      res,
      get auth() {
        if (!req.auth) throw unauthorized();
        return req.auth;
      },
    });
    if (result === undefined) res.status(204).end();
    else res.status(schemas.status ?? 200).json(result);
  };
}
