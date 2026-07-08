import type { FastifyInstance } from "fastify";
import type { FrameCountResponse, HealthResponse } from "../../shared/types.js";
import { ApiErrors } from "../errors.js";
import { Mp3FrameCounter } from "../mp3/public.js";

export async function registerEndpoints(app: FastifyInstance): Promise<void> {
  app.get("/health", async (): Promise<HealthResponse> => {
    return {
      status: "ok",
      service: "framewise-api",
      uptime: process.uptime(),
    };
  });

  /**
   * Accept an MP3 upload and respond with the number of MPEG-1 Layer III
   * frames it contains. The file is streamed straight into the counter, so the
   * whole file is never held in memory.
   */
  app.post("/file-upload", async (request): Promise<FrameCountResponse> => {
    // `request.file()` throws if the request isn't multipart at all; turn that
    // into a clear 400 rather than leaking a framework error.
    let data;
    try {
      data = await request.file();
    } catch {
      throw ApiErrors.notMultipart();
    }

    if (!data) {
      throw ApiErrors.noFile();
    }

    const counter = new Mp3FrameCounter();
    for await (const chunk of data.file) {
      counter.write(chunk);
    }

    // With `throwFileSizeLimit: false`, an over-limit file is truncated rather
    // than throwing; detect that and report it instead of returning a count
    // for a partial file.
    if (data.file.truncated) {
      throw ApiErrors.fileTooLarge();
    }

    const frameCount = counter.end();

    if (frameCount === 0) {
      throw ApiErrors.notValidMp3();
    }

    return { frameCount };
  });
}
