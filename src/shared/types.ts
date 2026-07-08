/**
 * Contracts shared between the Fastify server and the React client.
 *
 * Define request/response shapes here once and import them on both sides
 * so an endpoint's payload is typed end-to-end.
 */

/** Common envelope for API errors. */
export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
}

/** GET /health */
export interface HealthResponse {
  status: "ok";
  service: string;
  uptime: number;
}

/** POST /file-upload success response. */
export interface FrameCountResponse {
  frameCount: number;
}

/**
 * Max upload size in bytes (200 MB) — covers long, high-bitrate recordings.
 * Enforced by the server; the client only displays it as a hint.
 */
export const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;
