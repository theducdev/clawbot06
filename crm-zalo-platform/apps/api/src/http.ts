import type { Response } from 'express';

export function ok<T>(res: Response, data: T) {
  return res.json({ success: true, data });
}

export function fail(res: Response, status: number, errorCode: string, message: string, details?: unknown) {
  return res.status(status).json({
    success: false,
    error: { errorCode, message, details },
  });
}
