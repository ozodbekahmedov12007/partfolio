import type { Request, RequestHandler, Response } from 'express';
import { z } from 'zod';

/**
 * Wraps a route handler so validation failures become 400s and any other
 * rejection becomes `fallbackMessage` with `errorStatus` (500 by default).
 */
export function route(
  fallbackMessage: string,
  handler: (req: Request, res: Response) => unknown,
  errorStatus = 500
): RequestHandler {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.issues });
        return;
      }
      console.error(fallbackMessage, error);
      if (!res.headersSent) res.status(errorStatus).json({ error: fallbackMessage });
    }
  };
}
