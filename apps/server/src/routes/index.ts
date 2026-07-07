import type { FastifyInstance } from "fastify";
import type {
  CreateFrameRequest,
  CreateFrameResponse,
  Frame,
  HealthResponse,
  ListFramesResponse,
} from "@framewise/shared";

// In-memory store — swap for a real datastore later.
const frames: Frame[] = [];
let nextId = 1;

export async function registerRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", async (): Promise<HealthResponse> => {
    return {
      status: "ok",
      service: "framewise-api",
      uptime: process.uptime(),
    };
  });

  app.get("/frames", async (): Promise<ListFramesResponse> => {
    return { frames };
  });

  app.post<{ Body: CreateFrameRequest }>(
    "/frames",
    async (request, reply): Promise<CreateFrameResponse> => {
      const title = request.body?.title?.trim();
      if (!title) {
        return reply.code(400).send({
          error: "Bad Request",
          message: "`title` is required",
          statusCode: 400,
        });
      }

      const frame: Frame = {
        id: String(nextId++),
        title,
        createdAt: new Date().toISOString(),
      };
      frames.push(frame);

      return reply.code(201).send({ frame });
    },
  );
}
