import { describe, expect, it } from "vitest";
import { parseFrameLength } from "../frame.js";

describe("parseFrameLength", () => {
  it("computes the length of a 128 kbps / 44.1 kHz frame", () => {
    // FF FB 90 00 -> floor(144000 * 128 / 44100) = 417
    expect(parseFrameLength(new Uint8Array([0xff, 0xfb, 0x90, 0x0]))).toBe(417);
  });

  it("adds one byte when the padding bit is set", () => {
    expect(parseFrameLength(new Uint8Array([0xff, 0xfb, 0x92, 0x0]))).toBe(418);
  });

  it("computes the length of a 320 kbps frame", () => {
    expect(parseFrameLength(new Uint8Array([0xff, 0xfb, 0xe0, 0x0]))).toBe(
      1044,
    );
  });

  it.each([
    ["a bad sync word", [0x0, 0x0, 0x90, 0x0]],
    ["MPEG-2 (out of scope)", [0xff, 0xf3, 0x90, 0x0]],
    ["Layer II (out of scope)", [0xff, 0xfd, 0x90, 0x0]],
    ["a free bitrate", [0xff, 0xfb, 0x0, 0x0]],
    ["a bad bitrate", [0xff, 0xfb, 0xf0, 0x0]],
    ["a reserved sample rate", [0xff, 0xfb, 0x9c, 0x0]],
  ])("returns null for %s", (_label, bytes) => {
    expect(parseFrameLength(new Uint8Array(bytes))).toBeNull();
  });

  it("returns null when fewer than 4 bytes are available", () => {
    expect(parseFrameLength(new Uint8Array([0xff, 0xfb]))).toBeNull();
  });

  it("reads a header at a non-zero offset", () => {
    const bytes = new Uint8Array([0x00, 0x00, 0xff, 0xfb, 0x90, 0x0]);
    expect(parseFrameLength(bytes, 2)).toBe(417);
  });
});
