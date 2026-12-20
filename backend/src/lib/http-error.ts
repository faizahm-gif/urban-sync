import type { Request, RequestHandler } from "express";
import type { z } from "zod";

/** An expected failure with the HTTP status and the message the screen shows. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

/** Parses the request body with a Zod schema, or throws a 400 with the first problem's message. */
export function parseBody<T extends z.ZodType>(schema: T, request: Request): z.infer<T> {
  const result = schema.safeParse(request.body ?? {});
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message ?? "Check the form and try again.");
  return result.data;
}

/** Wraps an async handler so an HttpError becomes its status and message, and anything else goes to the error handler. */
export function handle(handler: RequestHandler): RequestHandler {
  return async (request, response, next) => {
    try {
      await handler(request, response, next);
    } catch (error) {
      if (error instanceof HttpError) {
        response.status(error.status).json({ message: error.message });
        return;
      }
      next(error);
    }
  };
}
