import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import { registerRoutes } from "./routes/index.js";

export function buildServer(): FastifyInstance {
  const app = Fastify({
    logger: {
      transport:
        process.env.NODE_ENV === "production"
          ? undefined
          : { target: "pino-pretty" },
    },
  });

  app.register(cors, {
    origin: process.env.CORS_ORIGIN?.split(",") ?? true,
  });

  app.register(registerRoutes, { prefix: "/api" });

  return app;
}
