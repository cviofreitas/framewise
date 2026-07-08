/**
 * Centralised HTTP error handling.
 *
 * Route code throws an {@link HttpError} with a status and a message; a single
 * Fastify error handler turns every error — ours or unexpected — into the same
 * {@link ApiError} JSON shape, so error responses are consistent everywhere.
 */

import { STATUS_CODES } from "node:http";
import type { FastifyError, FastifyInstance } from "fastify";
import { MAX_UPLOAD_BYTES, type ApiError } from "../shared/types.js";

/** An error carrying the HTTP status code to respond with. */
export class HttpError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
  }
}

/**
 * Catalogue of the API's error responses. Each entry owns one error's status
 * code and message, so wording and codes live in a single place.
 */
export const ApiErrors = {
  notMultipart: (): HttpError =>
    new HttpError(
      400,
      "Expected a multipart form upload containing a 'file' field.",
    ),
  noFile: (): HttpError =>
    new HttpError(
      400,
      "No file was uploaded (expected a multipart 'file' field).",
    ),
  fileTooLarge: (): HttpError =>
    new HttpError(
      413,
      `File exceeds the maximum allowed size of ${MAX_UPLOAD_BYTES} bytes.`,
    ),
  notValidMp3: (): HttpError =>
    new HttpError(
      422,
      "No MPEG-1 Layer III frames were found. Ensure the file is an MP3",
    ),
};

/**
 * Install the single error handler for the app. Any thrown error is serialised
 * to the shared `ApiError` shape:
 *   - `HttpError` (and framework errors that carry a `statusCode`) keep it, and
 *     their message is surfaced to the client.
 *   - Anything else becomes a 500 with a generic message; the real error is
 *     logged rather than leaked.
 */
export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    const statusCode = error.statusCode ?? 500;

    if (statusCode >= 500) {
      request.log.error(error);
    }

    const body: ApiError = {
      // The reason phrase is derived from the code, so it can never drift.
      error: STATUS_CODES[statusCode] ?? "Error",
      message:
        statusCode >= 500 ? "An unexpected error occurred." : error.message,
      statusCode,
    };

    reply.code(statusCode).send(body);
  });
}
