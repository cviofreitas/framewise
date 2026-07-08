import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import { MAX_UPLOAD_BYTES } from "../shared/types.js";
import { registerEndpoints } from "./routes/endpoints.js";
import { registerErrorHandler } from "./errors.js";

export function buildServer(): FastifyInstance {
  const app = Fastify({
    logger:
      process.env.NODE_ENV === "test"
        ? false // keep the test output clean
        : {
            transport:
              process.env.NODE_ENV === "production"
                ? undefined
                : { target: "pino-pretty" },
          },
  });

  app.register(cors, {
    origin: process.env.CORS_ORIGIN?.split(",") ?? true,
  });

  app.register(multipart, {
    // Truncate an over-limit file (and flag it) instead of throwing, so the
    // route can return a clean 413 rather than an unhandled error.
    throwFileSizeLimit: false,
    limits: {
      fileSize: MAX_UPLOAD_BYTES,
      files: 1,
    },
  });

  //TODO: Add rate limiting, Authentication/ Authorization

  registerErrorHandler(app);
  app.register(registerEndpoints);

  return app;
}
