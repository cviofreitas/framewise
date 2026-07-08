import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../../server.js";
import { makeFrames } from "../../mp3/tests/test-fixtures.js";

/** Build a multipart/form-data body with a single "file" part. */
function multipartUpload(
  fileBytes: Uint8Array,
  filename = "test.mp3",
  contentType = "audio/mpeg",
) {
  const boundary = "----framewiseTestBoundary";
  const head = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
      `Content-Type: ${contentType}\r\n\r\n`,
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
  return {
    headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
    payload: Buffer.concat([head, Buffer.from(fileBytes), tail]),
  };
}

describe("POST /file-upload", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = buildServer();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns the frame count for a valid MP3", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/file-upload",
      ...multipartUpload(makeFrames(5)),
    });
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toContain("application/json");
    expect(res.json()).toEqual({ frameCount: 5 });
  });

  it("returns 422 for a file with no MP3 frames", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/file-upload",
      ...multipartUpload(Buffer.from("this is not audio")),
    });
    expect(res.statusCode).toBe(422);
    expect(res.json()).toMatchObject({ statusCode: 422 });
  });

  it("returns 400 when the request is not multipart", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/file-upload",
      headers: { "content-type": "text/plain" },
      payload: "hello",
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ statusCode: 400 });
  });
});

describe("GET /health", () => {
  it("reports ok", async () => {
    const app = buildServer();
    await app.ready();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: "ok" });
    await app.close();
  });
});
