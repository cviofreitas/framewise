/**
 * Shared contracts between the Fastify API (`@framewise/server`)
 * and the React client (`@framewise/web`).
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

/** GET /api/health */
export interface HealthResponse {
  status: "ok";
  service: string;
  uptime: number;
}

/** A single frame — placeholder domain model for Framewise. */
export interface Frame {
  id: string;
  title: string;
  createdAt: string;
}

/** GET /api/frames */
export interface ListFramesResponse {
  frames: Frame[];
}

/** POST /api/frames */
export interface CreateFrameRequest {
  title: string;
}

/** POST /api/frames response */
export interface CreateFrameResponse {
  frame: Frame;
}
